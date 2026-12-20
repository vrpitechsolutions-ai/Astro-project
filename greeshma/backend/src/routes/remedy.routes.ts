import { Router } from 'express';
import { prisma } from '../config/database.config';
import { authenticate, requireRole } from '../middlewares/auth.middleware';

const router = Router();

router.post('/quote', authenticate, requireRole('ASTROLOGER'), async (req, res) => {
  const { userId, consultationId, poojaName, amount, notes, remedyType } = req.body;
  const quoteCode = `Q-${Date.now().toString().slice(-6)}`;
  const q = await prisma.remedyQuotation.create({ data: { quoteCode, userId, astrologerId: req.user!.id, consultationId, poojaName, amount: Number(amount), notes, remedyType: remedyType || 'PAID_POOJA', status: 'SENT_WHATSAPP' } });
  // WhatsApp Business API integration point: send template with quoteCode + pay link.
  res.status(201).json({ message: `Quotation ${quoteCode} created. WhatsApp send queued (integrate WhatsApp Business API).`, quotation: q });
});

router.get('/sent', authenticate, requireRole('ASTROLOGER'), async (req, res) => {
  const list = await prisma.remedyQuotation.findMany({ where: { astrologerId: req.user!.id }, orderBy: { createdAt: 'desc' }, include: { user: { select: { name: true, mobile: true } } } });
  res.json(list);
});

router.get('/my', authenticate, requireRole('USER'), async (req, res) => {

  const list = await prisma.remedyQuotation.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' } });
  res.json(list);
});

router.post('/:id/mark-paid', authenticate, async (req, res) => {
  // In production this is called by payment webhook (Razorpay/Cashfree) with signature verification.
  const q = await prisma.remedyQuotation.update({ where: { id: req.params.id }, data: { status: 'PAID' } });
  res.json({ message: 'Quotation marked PAID', quotation: q });
});
export default router;
