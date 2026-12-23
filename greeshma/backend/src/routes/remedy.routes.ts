import { Router } from 'express';
import { prisma } from '../config/database.config';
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

  const list = await prisma.remedyQuotation.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' } });
  res.json(list);
});

router.post('/:id/mark-paid', authenticate, async (req, res) => {
  // In production this is called by payment webhook (Razorpay/Cashfree) with signature verification.
  const q = await prisma.remedyQuotation.update({ where: { id: req.params.id }, data: { status: 'PAID' } });
  res.json({ message: 'Quotation marked PAID', quotation: q });
});
export default router;
