import { Router } from 'express';
import { ConsultationMode } from '@prisma/client';
import { prisma } from '../config/database.config';
import { authenticate, requireRole } from '../middlewares/auth.middleware';
import { getLevels } from '../services/platform-settings.service';

const router = Router();
const GST = 0.18;

function payoutPerMin(level: string, levels: Awaited<ReturnType<typeof getLevels>>) {
  return levels.find(item => item.code === level)?.payoutPerMin
    ?? levels.find(item => item.code === 'ASSOCIATE')?.payoutPerMin
    ?? 0;
}

const activeInclude = {
  user: { select: { id: true, name: true, mobile: true, dob: true, birthTime: true, birthPlace: true, kundaliJson: true, shaniDetails: true, walletBalance: true, isNewUserOffer: true } },
  astrologer: { select: { id: true, name: true, level: true, rating: true } },
};


router.post('/start', authenticate, requireRole('USER'), async (req, res) => {
  const { astrologerId, mode } = req.body;
  const requestedMode = mode ?? ConsultationMode.AUDIO;
  if (!Object.values(ConsultationMode).includes(requestedMode)) {
    return res.status(400).json({ error: 'Invalid consultation mode' });
  }
  const astro = await prisma.astrologer.findUnique({ where: { id: astrologerId } });
  if (!astro || astro.status !== 'ACTIVE') return res.status(400).json({ error: 'Astrologer not available' });
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (requestedMode === ConsultationMode.VIDEO && !user.isSpecialVideo) {
    return res.status(403).json({ error: 'Video access is not enabled for this user' });
  }
  if (requestedMode === ConsultationMode.VIDEO && !astro.videoEnabled) {
    return res.status(400).json({ error: 'Video consultation is not available for this astrologer' });
  }
  const minRequired = user.isNewUserOffer ? 0 : 10; // first 5 min offer handled by pricing rule
  if (user.walletBalance < minRequired) return res.status(402).json({ error: 'Insufficient balance. Please recharge.' });

  const consultation = await prisma.consultation.create({
    data: { userId: user.id, astrologerId, mode: requestedMode, status: 'ACTIVE', startedAt: new Date() },
  });
  res.status(201).json({ consultation, message: 'Consultation started. Billing runs per-minute; kundali/summary visible only while ACTIVE.' });
});

router.post('/:id/end', authenticate, async (req, res) => {
  const c = await prisma.consultation.findUnique({ where: { id: req.params.id }, include: { astrologer: true, user: true } });
  if (!c) return res.status(404).json({ error: 'Consultation not found' });
  if (c.status !== 'ACTIVE') return res.status(400).json({ error: 'Consultation not active' });
  const end = new Date();
  const seconds = Math.max(60, Math.floor((end.getTime() - (c.startedAt?.getTime() || end.getTime())) / 1000));
  const minutes = Math.ceil(seconds / 60);

  // Pricing: new user offer first 5 min = Rs 5 total (base), else Rs 10/min. GST 18% on base.
  let baseCharge = 0;
  if (c.user.isNewUserOffer) {
    baseCharge = 5; // flat for first 5 minutes (MVP rule)
    await prisma.user.update({ where: { id: c.userId }, data: { isNewUserOffer: false } });
  } else {
    baseCharge = minutes * 10;
  }
  const gstAmount = +(baseCharge * GST).toFixed(2);
  const total = +(baseCharge + gstAmount).toFixed(2);

  const levels = await getLevels();
  const perMin = payoutPerMin(c.astrologer.level, levels);
  let astrologerEarning = +(minutes * perMin);
  // First-call guarantee
  if (!c.astrologer.isFirstCallDone) {
    astrologerEarning = Math.max(astrologerEarning, 10);
    await prisma.astrologer.update({ where: { id: c.astrologerId }, data: { isFirstCallDone: true } });
  }

  const newBalance = +(c.user.walletBalance - total).toFixed(2);
  await prisma.user.update({ where: { id: c.userId }, data: { walletBalance: newBalance } });
  await prisma.walletLedger.create({ data: { userId: c.userId, type: 'CONSULTATION_DEBIT', baseAmount: baseCharge, gstAmount, totalPaid: total, balanceAfter: newBalance, referenceId: c.id, description: `Consultation ${minutes} min` } });
  await prisma.walletLedger.create({ data: { userId: c.userId, type: 'ASTROLOGER_CREDIT', baseAmount: astrologerEarning, gstAmount: 0, totalPaid: astrologerEarning, balanceAfter: newBalance, referenceId: c.id, description: `Astrologer earning (${c.astrologer.level})` } });

  const updated = await prisma.consultation.update({
    where: { id: c.id },
    data: { status: 'COMPLETED', endedAt: end, durationSeconds: seconds, baseCharge, gstAmount, astrologerEarning },
  });
  await prisma.astrologer.update({ where: { id: c.astrologerId }, data: { totalCalls: { increment: 1 } } });
  res.json({ consultation: updated, minutes, baseCharge, gstAmount, total, astrologerEarning, message: 'Call ended. Kundali/AI summary auto-hidden.' });
});

router.post('/:id/rate', authenticate, requireRole('USER'), async (req, res) => {
  const { rating, review } = req.body;
  const c = await prisma.consultation.update({ where: { id: req.params.id }, data: { rating: Number(rating), review } });
  // update astrologer avg rating (simple)
  const agg = await prisma.consultation.aggregate({ where: { astrologerId: c.astrologerId, rating: { not: null } }, _avg: { rating: true } });
  await prisma.astrologer.update({ where: { id: c.astrologerId }, data: { rating: agg._avg.rating || 5 } });
  res.json(c);
});

router.post('/:id/summary', authenticate, requireRole('ASTROLOGER'), async (req, res) => {
  const { aiSummary, category, isSolved, astrologerNotes } = req.body;
  const c = await prisma.consultation.update({ where: { id: req.params.id }, data: { aiSummary, category, isSolved: !!isSolved, astrologerNotes } });
  res.json({ message: 'Summary saved (AI-generated or manual). Visible to next astrologer only during active call.', consultation: c });
});

router.get('/active', authenticate, async (req, res) => {
  if (req.user!.role === 'ADMIN') return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
  const where = req.user!.role === 'ASTROLOGER'
    ? { astrologerId: req.user!.id, status: 'ACTIVE' as const }
    : { userId: req.user!.id, status: 'ACTIVE' as const };
  const consultation = await prisma.consultation.findFirst({ where, include: activeInclude, orderBy: { createdAt: 'desc' } });
  if (!consultation) return res.json(null);
  const pastSummaries = req.user!.role === 'ASTROLOGER'
    ? await prisma.consultation.findMany({
        where: { userId: consultation.userId, status: 'COMPLETED', aiSummary: { not: null }, id: { not: consultation.id } },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: { id: true, aiSummary: true, category: true, isSolved: true, createdAt: true, astrologer: { select: { name: true } } },
      })
    : [];
  res.json({ ...consultation, pastSummaries });
});

router.get('/:id', authenticate, async (req, res) => {

  const c = await prisma.consultation.findUnique({ where: { id: req.params.id }, include: { user: { select: { name: true, dob: true, birthTime: true, birthPlace: true, kundaliJson: true, shaniDetails: true } }, astrologer: { select: { name: true, level: true } } } });
  if (!c) return res.status(404).json({ error: 'Not found' });
  // Privacy: only expose kundali/summary when active
  if (c.status !== 'ACTIVE') {
    return res.json({ ...c, user: { name: c.user.name }, kundaliHidden: true, summaryHidden: true });
  }
  res.json(c);
});
export default router;
