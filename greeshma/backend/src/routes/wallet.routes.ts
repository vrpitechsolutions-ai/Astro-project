import { Router } from 'express';
import { z } from 'zod';
import { PaymentPurpose, PaymentStatus } from '@prisma/client';
import { prisma } from '../config/database.config';
import { envConfig } from '../config/env.config';
import { authenticate, requireRole } from '../middlewares/auth.middleware';
import { asyncRoute, cursorWhere, paginated, parseBody, parsePagination } from '../lib/http';
import { gstFor, round2 } from '../lib/money';
import { paymentProvider } from '../providers';
import { createNotification } from '../services/notification.service';
import { emitToPrincipal } from '../sockets/realtime';

const router = Router();
router.use(authenticate, requireRole('USER'));

const orderSchema = z.object({ amount: z.coerce.number().min(1), method: z.string().optional() });
const confirmSchema = z.object({ orderId: z.string().min(1), providerReference: z.string().optional(), signature: z.string().optional() });

async function settings() {
  return prisma.platformSettings.upsert({ where: { id: 'default' }, update: {}, create: { id: 'default' } });
}

router.get('/me', asyncRoute(async (req, res) => {
  const [entries, user] = await Promise.all([
    prisma.walletLedger.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' }, take: 50 }),
    prisma.user.findUnique({ where: { id: req.user!.id }, select: { walletBalance: true } }),
  ]);
  res.json({ balance: user?.walletBalance ?? 0, entries });
}));

router.get('/transactions', asyncRoute(async (req, res) => {
  const { limit, cursor } = parsePagination(req.query, 20, 100);
  const items = await prisma.walletLedger.findMany({
    where: { userId: req.user!.id, ...(cursorWhere(cursor) || {}) },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: limit,
  });
  res.json(paginated(items, limit));
}));

router.post('/recharge/order', asyncRoute(async (req, res) => {
  const input = parseBody(orderSchema, req.body);
  const s = await settings();
  if (input.amount < s.minRechargeAmount) return res.status(400).json({ error: `Minimum recharge is Rs ${s.minRechargeAmount}` });
  const baseAmount = round2(input.amount);
  const gstAmount = gstFor(baseAmount, s.gstPercent);
  const total = round2(baseAmount + gstAmount);
  const order = await prisma.paymentOrder.create({
    data: {
      userId: req.user!.id,
      principalId: req.user!.id,
      role: 'USER',
      purpose: 'WALLET_RECHARGE',
      provider: (envConfig.paymentProvider === 'mock' ? 'MOCK' : envConfig.paymentProvider.toUpperCase()) as any,
      amount: baseAmount,
      gstAmount,
      total,
      metadata: { method: input.method || 'UPI' },
    },
  });
  const result = await paymentProvider.createOrder({ orderId: order.id, amount: total, currency: s.currency, purpose: 'WALLET_RECHARGE', metadata: { userId: req.user!.id, method: input.method } });
  await prisma.paymentOrder.update({ where: { id: order.id }, data: { providerOrderId: result.providerOrderId } });
  res.status(201).json({ orderId: order.id, amount: baseAmount, gst: gstAmount, total, provider: paymentProvider.name, paymentParams: result.paymentParams });
}));

router.post('/recharge/confirm', asyncRoute(async (req, res) => {
  const input = parseBody(confirmSchema, req.body);
  const order = await prisma.paymentOrder.findFirst({ where: { id: input.orderId, principalId: req.user!.id, purpose: 'WALLET_RECHARGE' } });
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.status === 'CAPTURED') {
    const entry = await prisma.walletLedger.findFirst({ where: { idempotencyKey: `recharge:${order.id}` } });
    const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { walletBalance: true } });
    return res.json({ balance: user?.walletBalance ?? 0, entry });
  }
  const verified = await paymentProvider.verifyPayment({ providerOrderId: order.providerOrderId, providerReference: input.providerReference, signature: input.signature });
  if (!verified) return res.status(400).json({ error: 'Payment verification failed' });
  const existing = await prisma.walletLedger.findUnique({ where: { idempotencyKey: `recharge:${order.id}` } });
  const user = existing
    ? await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } })
    : await prisma.user.update({ where: { id: req.user!.id }, data: { walletBalance: { increment: order.amount } } });
  const entry = existing || await prisma.walletLedger.create({
    data: {
      userId: req.user!.id,
      type: 'RECHARGE',
      direction: 'CREDIT',
      baseAmount: order.amount,
      gstAmount: order.gstAmount,
      totalPaid: order.total,
      balanceAfter: user.walletBalance,
      sourceType: 'PAYMENT_ORDER',
      sourceId: order.id,
      idempotencyKey: `recharge:${order.id}`,
      referenceId: input.providerReference || order.providerOrderId,
      description: `Wallet recharge Rs ${order.amount} + GST Rs ${order.gstAmount}`,
    },
  });
  await prisma.paymentOrder.update({ where: { id: order.id }, data: { status: 'CAPTURED', providerReference: input.providerReference, confirmedAt: new Date() } });
  emitToPrincipal('USER', req.user!.id, 'wallet.updated', { balance: user.walletBalance });
  await createNotification({ principalId: req.user!.id, role: 'USER', type: 'WALLET_UPDATED', title: 'Wallet recharged', body: `Rs ${order.amount} added to your wallet`, data: { orderId: order.id } });
  res.json({ balance: user.walletBalance, entry });
}));

router.post('/recharge', asyncRoute(async (req, res) => {
  const input = parseBody(orderSchema, req.body);
  const s = await settings();
  if (input.amount < s.minRechargeAmount) return res.status(400).json({ error: `Minimum recharge is Rs ${s.minRechargeAmount}` });
  const baseAmount = round2(input.amount);
  const gstAmount = gstFor(baseAmount, s.gstPercent);
  const total = round2(baseAmount + gstAmount);
  const order = await prisma.paymentOrder.create({
    data: {
      userId: req.user!.id,
      principalId: req.user!.id,
      role: 'USER',
      purpose: PaymentPurpose.WALLET_RECHARGE,
      status: PaymentStatus.CAPTURED,
      provider: 'MOCK',
      amount: baseAmount,
      gstAmount,
      total,
      confirmedAt: new Date(),
    },
  });
  const user = await prisma.user.update({ where: { id: req.user!.id }, data: { walletBalance: { increment: baseAmount } } });
  const entry = await prisma.walletLedger.create({
    data: {
      userId: req.user!.id,
      type: 'RECHARGE',
      direction: 'CREDIT',
      baseAmount,
      gstAmount,
      totalPaid: total,
      balanceAfter: user.walletBalance,
      sourceType: 'PAYMENT_ORDER',
      sourceId: order.id,
      idempotencyKey: `recharge:${order.id}`,
      description: `Recharge Rs ${baseAmount} + GST Rs ${gstAmount}`,
    },
  });
  emitToPrincipal('USER', req.user!.id, 'wallet.updated', { balance: user.walletBalance });
  res.json({ message: 'Recharge credited (dev mode; integrate payment gateway webhook for production)', balance: user.walletBalance, entry });
}));

export default router;
