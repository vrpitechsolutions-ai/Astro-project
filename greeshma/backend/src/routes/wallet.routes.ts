import { Router } from 'express';
import { prisma } from '../config/database.config';
import { authenticate, requireRole } from '../middlewares/auth.middleware';

const router = Router();
const GST = 0.18;

router.get('/me', authenticate, requireRole('USER'), async (req, res) => {
  const entries = await prisma.walletLedger.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' }, take: 50 });
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { walletBalance: true } });
  res.json({ balance: user?.walletBalance ?? 0, entries });
});

router.post('/recharge', authenticate, requireRole('USER'), async (req, res) => {
  const baseAmount = Number(req.body.baseAmount);
  if (!baseAmount || baseAmount < 50) return res.status(400).json({ error: 'Minimum recharge is Rs 50' });
  const gstAmount = +(baseAmount * GST).toFixed(2);
  const totalPaid = +(baseAmount + gstAmount).toFixed(2);
  const user = await prisma.user.update({ where: { id: req.user!.id }, data: { walletBalance: { increment: baseAmount } } });
  const entry = await prisma.walletLedger.create({ data: { userId: req.user!.id, type: 'RECHARGE', baseAmount, gstAmount, totalPaid, balanceAfter: user.walletBalance, description: `Recharge Rs ${baseAmount} + GST Rs ${gstAmount}` } });
  // Real integration: create Razorpay/Cashfree order here and confirm via webhook.
  res.json({ message: 'Recharge credited (dev mode; integrate payment gateway webhook for production)', balance: user.walletBalance, entry });
});
export default router;
