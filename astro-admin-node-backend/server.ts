import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import crypto from 'crypto';
import http from 'http';
import { Server } from 'socket.io';
import { PrismaClient } from '@prisma/client';
import { generateToken, authenticate, authorizeRoles } from './auth';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const httpServer = http.createServer(app);
const io = new Server(httpServer, { cors: { origin: '*' } });

app.use(cors());
app.use(express.json());

const activeCallTimers = new Map<number, { warningTimer: NodeJS.Timeout; autoCutTimer: NodeJS.Timeout }>();
const ENCRYPTION_KEY = crypto.scryptSync(process.env.SUMMARY_SECRET || 'astro-secret-key', 'salt', 32);

function encryptText(text: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
  return `${iv.toString('hex')}:${cipher.update(text, 'utf8', 'hex') + cipher.final('hex')}`;
}

function decryptText(encryptedText: string): string {
  const [ivHex, content] = encryptedText.split(':');
  const decipher = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, Buffer.from(ivHex, 'hex'));
  return decipher.update(content, 'hex', 'utf8') + decipher.final('utf8');
}

async function ensureInitialData() {
  await prisma.adminSetting.upsert({ where: { id: 1 }, update: {}, create: { id: 1, gstRate: 18.0 } });
  await prisma.priorityWeight.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, ratingWeight: 40, avgMinWeight: 20, callsWeight: 20, repeatWeight: 20 },
  });
  if (!(await prisma.wallet.findUnique({ where: { userId: 1 } }))) {
    const w = await prisma.wallet.create({ data: { userId: 1, balance: 500 } });
    await prisma.ledgerEntry.create({
      data: { walletId: w.id, type: 'CREDIT', amount: 500, description: 'Initial Welcome Balance', referenceId: 'init_user_1' },
    });
  }
}

async function recalculateAllRankings() {
  const w = await prisma.priorityWeight.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, ratingWeight: 40, avgMinWeight: 20, callsWeight: 20, repeatWeight: 20 },
  });
  const list = await prisma.astrologer.findMany();
  for (const a of list) {
    const score =
      (a.rating / 5) * w.ratingWeight +
      Math.min(a.avgMin / 30, 1) * w.avgMinWeight +
      Math.min(a.totalCalls / 100, 1) * w.callsWeight +
      (a.repeatPercent / 100) * w.repeatWeight;
    await prisma.astrologer.update({ where: { id: a.id }, data: { rankingScore: Number(score.toFixed(2)) } });
  }
}

async function recordLedgerTransaction(walletId: number, type: 'CREDIT' | 'DEBIT', amount: number, description: string, referenceId?: string) {
  return await prisma.$transaction(async (tx) => {
    const entry = await tx.ledgerEntry.create({ data: { walletId, type, amount, description, referenceId } });
    const updatedWallet = await tx.wallet.update({
      where: { id: walletId },
      data: { balance: { increment: type === 'CREDIT' ? amount : -amount } },
    });
    return { entry, updatedWallet };
  });
}

function clearCallTimers(callId: number) {
  const timers = activeCallTimers.get(callId);
  if (timers) {
    clearTimeout(timers.warningTimer);
    clearTimeout(timers.autoCutTimer);
    activeCallTimers.delete(callId);
  }
}

function scheduleCallCutoff(callId: number, balance: number, isNewUser: boolean) {
  clearCallTimers(callId);
  const maxMinutes = isNewUser ? (balance >= 5 ? 5 + Math.floor((balance - 5) / 11.8) : 0) : Math.floor(balance / 11.8);
  const totalAllowedMs = Math.max(40, maxMinutes * 60) * 1000;
  const warningMs = Math.max(5000, totalAllowedMs - 30000);

  const warningTimer = setTimeout(() => {
    io.to('call_' + callId).emit('low_balance_warning', {
      callId,
      remainingSec: 30,
      message: 'Low balance! Recharge within 30 seconds or call will auto-disconnect.',
    });
  }, warningMs);

  const autoCutTimer = setTimeout(async () => {
    await finalizeCallSession(callId);
  }, totalAllowedMs);

  activeCallTimers.set(callId, { warningTimer, autoCutTimer });
  return totalAllowedMs / 1000;
}

async function finalizeCallSession(callId: number) {
  clearCallTimers(callId);
  const session = await prisma.callSession.findUnique({ where: { id: callId } });
  if (!session || session.status !== 'ONGOING' || !session.startTime) return null;

  const endTime = new Date();
  const durationSec = Math.max(1, Math.ceil((endTime.getTime() - session.startTime.getTime()) / 1000));
  const minutes = Math.ceil(durationSec / 60);
  const baseCharge = session.isNewUser ? (minutes <= 5 ? 5 : 5 + (minutes - 5) * 10) : (session.isNewAstro ? Math.max(5, minutes) : minutes) * 10;
  const setting = await prisma.adminSetting.findUnique({ where: { id: 1 } });
  const gstCharge = Number((baseCharge * ((setting?.gstRate ?? 18) / 100)).toFixed(2));
  const totalCharge = Number((baseCharge + gstCharge).toFixed(2));

  const wallet = await prisma.wallet.findUnique({ where: { userId: session.userId } });
  if (wallet) await recordLedgerTransaction(wallet.id, 'DEBIT', totalCharge, 'Call #' + session.id + ' charge', 'call_' + session.id);

  const astro = await prisma.astrologer.findUnique({ where: { id: session.astrologerId } });
  if (astro) {
    await prisma.astrologer.update({
      where: { id: astro.id },
      data: { totalCalls: { increment: 1 }, payoutDue: { increment: Number((baseCharge * (astro.payoutSlab / 100)).toFixed(2)) } },
    });
  }

  const updated = await prisma.callSession.update({
    where: { id: session.id },
    data: { status: 'COMPLETED', endTime, durationSec, baseCharge, gstCharge, totalCharge },
  });
  io.to('call_' + session.id).emit('call_ended', { callId: session.id, bill: updated });
  return updated;
}
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'OK', service: 'AstroConnect Backend API', timestamp: new Date() });
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  const { role, id, email, adminKey } = req.body;
  if (role === 'ADMIN') {
    if (adminKey !== (process.env.ADMIN_KEY || 'admin123')) {
      return res.status(401).json({ success: false, message: 'Invalid Admin Key' });
    }
    const token = generateToken({ id: 0, role: 'ADMIN', email: email || 'admin@astroconnect.com' });
    return res.json({ success: true, role: 'ADMIN', token });
  }
  if (role === 'ASTROLOGER') {
    const astro = await prisma.astrologer.findUnique({ where: { email: String(email) } });
    if (!astro) return res.status(404).json({ success: false, message: 'Astrologer not found' });
    const token = generateToken({ id: astro.id, role: 'ASTROLOGER', email: astro.email });
    return res.json({ success: true, role: 'ASTROLOGER', astrologerId: astro.id, token });
  }
  const userId = Number(id || 1);
  const token = generateToken({ id: userId, role: 'USER', email: email || `user${userId}@astro.com` });
  res.json({ success: true, role: 'USER', userId, token });
});

app.get('/api/astrologers', async (req: Request, res: Response) => {
  const { status, search } = req.query;
  const where: any = {};
  if (status && status !== 'ALL') where.status = String(status);
  if (search) where.OR = [{ name: { contains: String(search), mode: 'insensitive' } }, { email: { contains: String(search), mode: 'insensitive' } }];
  const data = await prisma.astrologer.findMany({ where, include: { documents: true, reviews: true, payouts: true, recordings: true }, orderBy: { rankingScore: 'desc' } });
  res.json({ success: true, data });
});

app.get('/api/astrologers/:id/profile', async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 5);
  const astro = await prisma.astrologer.findUnique({ where: { id }, include: { documents: true } });
  if (!astro) return res.status(404).json({ success: false, message: 'Astrologer not found' });

  const reviews = await prisma.review.findMany({ where: { astrologerId: id }, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' } });
  const isAvailable = astro.status === 'APPROVED' && astro.isLiveOnline;
  res.json({ success: true, profile: astro, availability: { online: isAvailable, modes: isAvailable ? ['AUDIO', 'CHAT'] : [] }, reviews: { page, limit, data: reviews } });
});

app.post('/api/astrologers', authenticate, authorizeRoles('ADMIN'), async (req: Request, res: Response) => {
  const { name, email, phone, level, payoutSlab, panUrl, certUrl } = req.body;
  const astro = await prisma.astrologer.create({
    data: {
      name, email, phone,
      level: level || 'JUNIOR',
      payoutSlab: Number(payoutSlab) || 50,
      status: 'PENDING',
      rankingScore: 70,
      documents: {
        create: [
          { docType: 'PAN Card', fileUrl: panUrl || 'pan_' + name.toLowerCase().replace(/\s+/g, '_') + '.pdf', status: 'PENDING' },
          { docType: 'Astrology Certificate', fileUrl: certUrl || 'cert_' + name.toLowerCase().replace(/\s+/g, '_') + '.pdf', status: 'PENDING' },
        ],
      },
    },
    include: { documents: true },
  });
  await prisma.auditLog.create({ data: { astrologerId: astro.id, action: 'ASTROLOGER_ADDED', details: 'Created astrologer ' + name } });
  res.status(201).json({ success: true, data: astro });
});

app.put('/api/astrologers/:id/status', authenticate, authorizeRoles('ADMIN'), async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { status, reason } = req.body;
  const updated = await prisma.astrologer.update({ where: { id }, data: { status } });
  await prisma.auditLog.create({ data: { astrologerId: id, action: 'STATUS_' + status, details: reason || 'Status set to ' + status } });
  res.json({ success: true, data: updated });
});

app.put('/api/astrologers/:id/promote', authenticate, authorizeRoles('ADMIN'), async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { level, payoutSlab } = req.body;
  const updated = await prisma.astrologer.update({ where: { id }, data: { ...(level && { level }), ...(payoutSlab && { payoutSlab: Number(payoutSlab) }) } });
  await prisma.auditLog.create({ data: { astrologerId: id, action: 'LEVEL_OR_SLAB_UPDATED', details: updated.level + ' (' + updated.payoutSlab + '%)' } });
  res.json({ success: true, data: updated });
});

app.put('/api/astrologers/:id/live', authenticate, authorizeRoles('ASTROLOGER', 'ADMIN'), async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const updated = await prisma.astrologer.update({ where: { id }, data: { isLiveOnline: Boolean(req.body.isLiveOnline) } });
  io.emit('astrologer_live_status', { astrologerId: id, isLiveOnline: updated.isLiveOnline });
  res.json({ success: true, data: updated });
});

app.put('/api/documents/:docId/verify', authenticate, authorizeRoles('ADMIN'), async (req: Request, res: Response) => {
  const docId = Number(req.params.docId);
  const { status, rejectReason } = req.body;
  const existing = await prisma.document.findUnique({ where: { id: docId } });
  if (!existing) return res.status(404).json({ success: false, message: 'Document not found' });
  if (existing.status !== 'PENDING') return res.status(400).json({ success: false, message: 'Document already ' + existing.status });

  const doc = await prisma.document.update({ where: { id: docId }, data: { status, rejectReason: status === 'REJECTED' ? rejectReason || 'Rejected' : null } });
  await prisma.auditLog.create({ data: { astrologerId: doc.astrologerId, action: 'DOC_' + status, details: doc.docType + ' -> ' + status } });
  res.json({ success: true, data: doc });
});

app.post('/api/payouts/:id/settle', authenticate, authorizeRoles('ADMIN'), async (req: Request, res: Response) => {
  const payout = await prisma.payoutHistory.update({ where: { id: Number(req.params.id) }, data: { status: 'SETTLED', transactionId: req.body.transactionId || 'TXN_' + Date.now(), settledAt: new Date() } });
  await prisma.astrologer.update({ where: { id: payout.astrologerId }, data: { payoutDue: { decrement: payout.payoutAmount } } });
  await prisma.auditLog.create({ data: { astrologerId: payout.astrologerId, action: 'PAYOUT_SETTLED', details: 'Settled Rs.' + payout.payoutAmount } });
  res.json({ success: true, data: payout });
});

app.get('/api/ranking/weights', authenticate, authorizeRoles('ADMIN'), async (_req: Request, res: Response) => {
  res.json({ success: true, data: await prisma.priorityWeight.findUnique({ where: { id: 1 } }) });
});

app.put('/api/ranking/weights', authenticate, authorizeRoles('ADMIN'), async (req: Request, res: Response) => {
  const { ratingWeight, avgMinWeight, callsWeight, repeatWeight } = req.body;
  if (Number(ratingWeight) + Number(avgMinWeight) + Number(callsWeight) + Number(repeatWeight) !== 100) return res.status(400).json({ success: false, message: 'Weights must sum to 100' });
  const updated = await prisma.priorityWeight.upsert({
    where: { id: 1 },
    update: { ratingWeight: Number(ratingWeight), avgMinWeight: Number(avgMinWeight), callsWeight: Number(callsWeight), repeatWeight: Number(repeatWeight) },
    create: { id: 1, ratingWeight: Number(ratingWeight), avgMinWeight: Number(avgMinWeight), callsWeight: Number(callsWeight), repeatWeight: Number(repeatWeight) },
  });
  await recalculateAllRankings();
  await prisma.auditLog.create({ data: { action: 'WEIGHTS_UPDATED', details: ratingWeight + '/' + avgMinWeight + '/' + callsWeight + '/' + repeatWeight } });
  res.json({ success: true, data: updated });
});

app.get('/api/audit-logs', authenticate, authorizeRoles('ADMIN'), async (_req: Request, res: Response) => {
  res.json({ success: true, data: await prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }) });
});
app.post('/api/wallet/create-order', authenticate, authorizeRoles('USER'), async (req: Request, res: Response) => {
  const { userId, baseAmount } = req.body;
  const setting = await prisma.adminSetting.findUnique({ where: { id: 1 } });
  const gstAmount = Number((baseAmount * ((setting?.gstRate ?? 18) / 100)).toFixed(2));
  const order = await prisma.rechargeOrder.create({ data: { userId, gatewayOrderId: 'ord_' + Date.now(), baseAmount, gstAmount, totalAmount: Number((baseAmount + gstAmount).toFixed(2)) } });
  res.status(201).json({ success: true, order });
});

app.post('/api/wallet/webhook', async (req: Request, res: Response) => {
  const order = await prisma.rechargeOrder.findUnique({ where: { gatewayOrderId: req.body.gatewayOrderId } });
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
  if (order.status === 'PAID') return res.json({ success: true, message: 'Duplicate webhook ignored' });

  const wallet = await prisma.wallet.upsert({ where: { userId: order.userId }, create: { userId: order.userId, balance: 0 }, update: {} });
  const { updatedWallet } = await recordLedgerTransaction(wallet.id, 'CREDIT', order.baseAmount, 'Wallet Recharge', order.gatewayOrderId);
  const invoiceNumber = 'INV-' + new Date().getFullYear() + '-' + order.id;
  await prisma.rechargeOrder.update({ where: { id: order.id }, data: { status: 'PAID', invoiceNumber } });

  const ongoingCall = await prisma.callSession.findFirst({ where: { userId: order.userId, status: 'ONGOING' } });
  if (ongoingCall) {
    scheduleCallCutoff(ongoingCall.id, updatedWallet.balance, ongoingCall.isNewUser);
    io.to('call_' + ongoingCall.id).emit('recharge_success_in_call', { newBalance: updatedWallet.balance });
  }
  res.json({ success: true, invoiceNumber, newBalance: updatedWallet.balance });
});

app.get('/api/wallet/:userId', authenticate, authorizeRoles('USER', 'ADMIN'), async (req: Request, res: Response) => {
  res.json({ success: true, wallet: await prisma.wallet.findUnique({ where: { userId: Number(req.params.userId) }, include: { ledgers: { orderBy: { createdAt: 'desc' } } } }) });
});

app.post('/api/call/request', authenticate, authorizeRoles('USER'), async (req: Request, res: Response) => {
  const { userId, astrologerId, isNewUser, isNewAstro, consentTaken } = req.body;
  const wallet = await prisma.wallet.findUnique({ where: { userId } });
  if (!wallet || wallet.balance < (isNewUser ? 5 : 50)) return res.status(400).json({ success: false, message: 'Insufficient balance for minimum duration' });
  const session = await prisma.callSession.create({ data: { userId, astrologerId, isNewUser, isNewAstro, consentTaken, status: 'REQUESTED' } });
  io.to('astro_' + astrologerId).emit('incoming_call', session);
  res.status(201).json({ success: true, session });
});

app.post('/api/call/:id/start', authenticate, async (req: Request, res: Response) => {
  const callId = Number(req.params.id);
  const existing = await prisma.callSession.findUnique({ where: { id: callId } });
  if (!existing) return res.status(404).json({ success: false, message: 'Call not found' });
  const wallet = await prisma.wallet.findUnique({ where: { userId: existing.userId } });
  if (!wallet || wallet.balance <= 0) return res.status(400).json({ success: false, message: 'Insufficient balance' });

  const session = await prisma.callSession.update({ where: { id: callId }, data: { status: 'ONGOING', startTime: new Date() } });
  const allowedSec = scheduleCallCutoff(callId, wallet.balance, existing.isNewUser);
  res.json({ success: true, session, allowedSec, warningAtSec: Math.max(5, allowedSec - 30) });
});

app.post('/api/call/:id/end', authenticate, async (req: Request, res: Response) => {
  const bill = await finalizeCallSession(Number(req.params.id));
  if (!bill) return res.status(400).json({ success: false, message: 'Invalid or already ended session' });
  res.json({ success: true, bill });
});

app.post('/api/chat/start', authenticate, authorizeRoles('USER'), async (req: Request, res: Response) => {
  const { userId, astrologerId } = req.body;
  const wallet = await prisma.wallet.findUnique({ where: { userId } });
  if (!wallet || wallet.balance < 50) return res.status(400).json({ success: false, message: 'Insufficient balance for chat' });
  const session = await prisma.chatSession.create({ data: { userId, astrologerId, status: 'ACTIVE' } });
  res.status(201).json({ success: true, session });
});

app.post('/api/chat/:id/end', authenticate, async (req: Request, res: Response) => {
  const sessionId = Number(req.params.id);
  const chat = await prisma.chatSession.findUnique({ where: { id: sessionId }, include: { messages: { orderBy: { createdAt: 'asc' } } } });
  if (!chat || chat.status !== 'ACTIVE') return res.status(400).json({ success: false, message: 'Invalid chat session' });

  const durationSec = Math.max(1, Math.ceil((Date.now() - chat.createdAt.getTime()) / 1000));
  const minutes = Math.ceil(durationSec / 60);
  const totalCharge = Number((minutes * 10 * 1.18).toFixed(2));
  const wallet = await prisma.wallet.findUnique({ where: { userId: chat.userId } });
  if (wallet) await recordLedgerTransaction(wallet.id, 'DEBIT', totalCharge, 'Chat #' + sessionId + ' charge', 'chat_' + sessionId);

  const updated = await prisma.chatSession.update({ where: { id: sessionId }, data: { status: 'ENDED' } });
  res.json({ success: true, chat: updated, durationSec, totalCharge, transcript: chat.messages });
});

app.post('/api/call/:id/rate', authenticate, authorizeRoles('USER'), async (req: Request, res: Response) => {
  const callId = Number(req.params.id);
  const call = await prisma.callSession.findUnique({ where: { id: callId } });
  if (!call || call.status !== 'COMPLETED') return res.status(400).json({ success: false, message: 'Call must be completed' });

  const alreadyRated = await prisma.review.findUnique({ where: { callId } });
  if (alreadyRated) return res.status(400).json({ success: false, message: 'Duplicate rating not allowed' });

  const savedReview = await prisma.review.create({ data: { callId, astrologerId: call.astrologerId, rating: Number(req.body.rating), comment: req.body.review, userName: req.body.userName || 'Customer' } });
  const stats = await prisma.review.aggregate({ where: { astrologerId: call.astrologerId }, _avg: { rating: true }, _count: { rating: true } });
  await prisma.astrologer.update({ where: { id: call.astrologerId }, data: { rating: Number((stats._avg.rating || 0).toFixed(2)), totalRatings: stats._count.rating } });
  await recalculateAllRankings();
  res.status(201).json({ success: true, savedReview });
});

app.post('/api/call/:id/summary', authenticate, async (req: Request, res: Response) => {
  const call = await prisma.callSession.findUnique({ where: { id: Number(req.params.id) } });
  if (!call || !call.consentTaken) return res.status(403).json({ success: false, message: 'Consent required' });
  const record = await prisma.consultationSummary.create({ data: { callId: call.id, userId: call.userId, encryptedSummary: encryptText(JSON.stringify(req.body.summaryData)), status: req.body.summaryData.status || 'SOLVED' } });
  res.status(201).json({ success: true, id: record.id });
});

app.get('/api/user/:userId/summaries', authenticate, authorizeRoles('USER', 'ADMIN'), async (req: Request, res: Response) => {
  const records = await prisma.consultationSummary.findMany({ where: { userId: Number(req.params.userId) } });
  res.json({ success: true, history: records.map(r => ({ id: r.id, callId: r.callId, status: r.status, summary: JSON.parse(decryptText(r.encryptedSummary)) })) });
});

io.on('connection', (socket) => {
  socket.on('register_user', (userId: number) => socket.join('user_' + userId));
  socket.on('register_astrologer', (astroId: number) => socket.join('astro_' + astroId));
  socket.on('join_call', (callId: number) => socket.join('call_' + callId));
  socket.on('join_chat', (sessionId: number) => socket.join('chat_' + sessionId));
  socket.on('send_message', async (data: { sessionId: number; senderId: number; senderRole: string; message: string }) => {
    const saved = await prisma.chatMessage.create({ data: { ...data, isDelivered: true } });
    io.to('chat_' + data.sessionId).emit('receive_message', saved);
  });
});

export { app, httpServer, prisma };

const PORT = process.env.PORT || 5001;
if (process.env.NODE_ENV !== 'test') {
  ensureInitialData().then(() =>
    httpServer.listen(PORT, () => console.log('AstroConnect Secure Backend API running at http://localhost:' + PORT + '/'))
  );
}
