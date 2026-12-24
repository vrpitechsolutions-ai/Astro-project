import { Router } from 'express';
import { z } from 'zod';
import { PaymentPurpose, QuotationStatus } from '@prisma/client';
import { prisma } from '../config/database.config';
import { envConfig } from '../config/env.config';
import { authenticate, requireRole } from '../middlewares/auth.middleware';
import { sendQuotationWhatsApp } from '../services/whatsapp.service';

const router = Router();

router.post(
  '/quote',
  authenticate,
  requireRole('ASTROLOGER'),
  async (req, res) => {
    try {
      const {
        userId,
        consultationId,
        poojaName,
        amount,
        notes,
        remedyType,
      } = req.body;

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { mobile: true },
      });

      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      const quoteCode = `Q-${Date.now().toString().slice(-6)}`;

      const quotation = await prisma.remedyQuotation.create({
        data: {
          quoteCode,
          userId,
          astrologerId: req.user!.id,
          consultationId,
          poojaName,
          amount: Number(amount),
          notes,
          remedyType: remedyType || 'PAID_POOJA',
          status: 'PENDING',
        },
      });

      const paymentLink = `https://your-payment-domain.com/pay/${quotation.id}`;

      const whatsappResponse = await sendQuotationWhatsApp({
        mobile: user.mobile,
        quoteCode,
        poojaName,
        amount: Number(amount),
        paymentLink,
      });

      const updatedQuotation = await prisma.remedyQuotation.update({
        where: { id: quotation.id },
        data: { status: 'SENT_WHATSAPP' },
      });

      return res.status(201).json({
        success: true,
        message: 'Quotation sent successfully on WhatsApp',
        quotation: updatedQuotation,
        whatsappResponse,
      });
    } catch (error) {
      console.error('Quotation error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to create or send quotation',
      });
    }
  }
);

router.get('/sent', authenticate, requireRole('ASTROLOGER'), async (req, res) => {
  const list = await prisma.remedyQuotation.findMany({ where: { astrologerId: req.user!.id }, orderBy: { createdAt: 'desc' }, include: { user: { select: { name: true, mobile: true } } } });
  res.json(list);
});

router.get('/my', authenticate, requireRole('USER'), async (req, res) => {
import { asyncRoute, parseBody } from '../lib/http';
import { gstFor, round2 } from '../lib/money';
import { paymentProvider, whatsappProvider } from '../providers';
import { createNotification } from '../services/notification.service';

const router = Router();

const quoteSchema = z.object({
  userId: z.string().min(1),
  consultationId: z.string().optional(),
  poojaName: z.string().min(1),
  amount: z.coerce.number().min(1),
  notes: z.string().optional(),
  remedyType: z.string().default('PAID_POOJA'),
});

async function settings() {
  return prisma.platformSettings.upsert({ where: { id: 'default' }, update: {}, create: { id: 'default' } });
}

router.get('/free', asyncRoute(async (req, res) => {
  const type = typeof req.query.type === 'string' ? req.query.type : undefined;
  const items = await prisma.remedy.findMany({ where: { active: true, ...(type ? { type: type as any } : { isFree: true }) }, orderBy: { createdAt: 'asc' } });
  res.json({ items });
}));

router.post('/:id/mark-paid', authenticate, async (req, res) => {
  // In production this is called by payment webhook (Razorpay/Cashfree) with signature verification.
  const q = await prisma.remedyQuotation.update({ where: { id: req.params.id }, data: { status: 'PAID' } });
  res.json({ message: 'Quotation marked PAID', quotation: q });
});

router.get('/sent', authenticate, requireRole('ASTROLOGER'), asyncRoute(async (req, res) => {
  const items = await prisma.remedyQuotation.findMany({ where: { astrologerId: req.user!.id }, orderBy: { createdAt: 'desc' }, include: { user: { select: { name: true, mobile: true } } } });
  res.json({ items });
}));

router.get('/my', authenticate, requireRole('USER'), asyncRoute(async (req, res) => {
  const items = await prisma.remedyQuotation.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' }, include: { astrologer: { select: { name: true, expertId: true } } } });
  res.json({ items });
}));

router.post('/quote', authenticate, requireRole('ASTROLOGER'), asyncRoute(async (req, res) => {
  const input = parseBody(quoteSchema, req.body);
  const s = await settings();
  const quoteCode = `Q-${Date.now().toString().slice(-6)}`;
  const q = await prisma.remedyQuotation.create({
    data: {
      quoteCode,
      userId: input.userId,
      astrologerId: req.user!.id,
      consultationId: input.consultationId,
      poojaName: input.poojaName,
      amount: input.amount,
      currency: s.currency,
      notes: input.notes,
      remedyType: input.remedyType,
      status: QuotationStatus.PENDING,
      expiresAt: new Date(Date.now() + 7 * 86400 * 1000),
    },
  });
  await createNotification({
    principalId: input.userId,
    role: 'USER',
    type: 'QUOTATION',
    title: `New pooja quotation ${quoteCode}`,
    body: `${input.poojaName} · Rs ${input.amount}`,
    data: { quotationId: q.id, quoteCode },
  });
  res.status(201).json(q);
}));

router.post('/:id/share', authenticate, asyncRoute(async (req, res) => {
  const q = await prisma.remedyQuotation.findUnique({ where: { id: req.params.id }, include: { user: { select: { name: true, mobile: true } }, astrologer: { select: { name: true } } } });
  if (!q) return res.status(404).json({ error: 'Quotation not found' });
  if (req.user!.role !== 'ADMIN' && q.astrologerId !== req.user!.id && q.userId !== req.user!.id) return res.status(403).json({ error: 'Forbidden' });
  const message = `Pooja: ${q.poojaName} | Amount: Rs ${q.amount} | Quote ID ${q.quoteCode} | From: ${q.astrologer.name}${q.notes ? ` | ${q.notes}` : ''}`;
  const whatsappUrl = whatsappProvider.buildShareUrl({ mobile: q.user.mobile, message });
  const sent = await whatsappProvider.send({ to: q.user.mobile, message });
  const updated = await prisma.remedyQuotation.update({
    where: { id: q.id },
    data: { status: QuotationStatus.SENT_WHATSAPP, whatsappMessageId: sent.messageId || q.whatsappMessageId },
  });
  res.json({ whatsappUrl, quotation: updated });
}));

router.post('/:id/pay', authenticate, requireRole('USER'), asyncRoute(async (req, res) => {
  const q = await prisma.remedyQuotation.findUnique({ where: { id: req.params.id } });
  if (!q) return res.status(404).json({ error: 'Quotation not found' });
  if (q.userId !== req.user!.id) return res.status(403).json({ error: 'Forbidden' });
  if (q.status === 'PAID') return res.status(400).json({ error: 'Quotation already paid' });
  const s = await settings();
  const amount = round2(q.amount);
  const gst = gstFor(amount, s.gstPercent);
  const total = round2(amount + gst);
  const order = await prisma.paymentOrder.create({
    data: {
      userId: req.user!.id,
      principalId: req.user!.id,
      role: 'USER',
      purpose: PaymentPurpose.REMEDY_PAYMENT,
      provider: (envConfig.paymentProvider === 'mock' ? 'MOCK' : envConfig.paymentProvider.toUpperCase()) as any,
      amount,
      gstAmount: gst,
      total,
      referenceId: q.id,
      metadata: { quotationId: q.id, quoteCode: q.quoteCode },
    },
  });
  const result = await paymentProvider.createOrder({ orderId: order.id, amount: total, currency: s.currency, purpose: 'REMEDY_PAYMENT', metadata: { quotationId: q.id } });
  await prisma.paymentOrder.update({ where: { id: order.id }, data: { providerOrderId: result.providerOrderId } });
  res.status(201).json({ orderId: order.id, amount, gst, total, paymentParams: result.paymentParams, quotation: q });
}));

router.post('/:id/pay/confirm', authenticate, requireRole('USER'), asyncRoute(async (req, res) => {
  const q = await prisma.remedyQuotation.findUnique({ where: { id: req.params.id } });
  if (!q) return res.status(404).json({ error: 'Quotation not found' });
  if (q.userId !== req.user!.id) return res.status(403).json({ error: 'Forbidden' });
  if (q.status === 'PAID') return res.json({ quotation: q });
  const order = await prisma.paymentOrder.findFirst({ where: { referenceId: q.id, principalId: req.user!.id, purpose: 'REMEDY_PAYMENT' }, orderBy: { createdAt: 'desc' } });
  if (!order) return res.status(404).json({ error: 'Payment order not found' });
  const verified = await paymentProvider.verifyPayment({ providerOrderId: order.providerOrderId, providerReference: req.body?.providerReference, signature: req.body?.signature });
  if (!verified) return res.status(400).json({ error: 'Payment verification failed' });
  await prisma.paymentOrder.update({ where: { id: order.id }, data: { status: 'CAPTURED', confirmedAt: new Date() } });
  const updated = await prisma.remedyQuotation.update({ where: { id: q.id }, data: { status: 'PAID', paidAt: new Date() } });
  res.json({ quotation: updated });
}));

router.post('/:id/mark-paid', authenticate, asyncRoute(async (req, res) => {
  const q = await prisma.remedyQuotation.findUnique({ where: { id: req.params.id } });
  if (!q) return res.status(404).json({ error: 'Quotation not found' });
  if (req.user!.role !== 'ADMIN' && q.userId !== req.user!.id && q.astrologerId !== req.user!.id) return res.status(403).json({ error: 'Forbidden' });
  const updated = await prisma.remedyQuotation.update({ where: { id: q.id }, data: { status: 'PAID', paidAt: new Date() } });
  res.json({ message: 'Quotation marked PAID', quotation: updated });
}));

export default router;
