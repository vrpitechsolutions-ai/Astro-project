import { Router } from 'express';
import { prisma } from '../config/database.config';
import { asyncRoute } from '../lib/http';
import { paymentProvider } from '../providers';

const router = Router();

router.post('/webhooks/razorpay', asyncRoute(async (req, res) => {
  const rawBody = (req as any).rawBody as Buffer | undefined;
  const signature = req.headers['x-razorpay-signature'];
  if (!rawBody || typeof signature !== 'string') return res.status(400).json({ error: 'Missing webhook signature' });
  if (!paymentProvider.verifySignature(rawBody, signature)) return res.status(400).json({ error: 'Invalid webhook signature' });
  const payload = req.body as any;
  const eventId = String(payload?.payload?.payment?.entity?.id || payload?.event || `${Date.now()}`);
  await prisma.paymentWebhookEvent.upsert({
    where: { eventId },
    update: { signatureValid: true, processedAt: new Date() },
    create: { provider: 'RAZORPAY', eventId, payload, signatureValid: true, processedAt: new Date() },
  });
  const entity = payload?.payload?.payment?.entity;
  if (payload?.event === 'payment.captured' && entity?.order_id) {
    const order = await prisma.paymentOrder.findFirst({ where: { providerOrderId: entity.order_id } });
    if (order && order.status !== 'CAPTURED') {
      await prisma.paymentOrder.update({ where: { id: order.id }, data: { status: 'CAPTURED', providerReference: entity.id, confirmedAt: new Date() } });
      if (order.purpose === 'WALLET_RECHARGE' && order.userId) {
        await prisma.user.update({ where: { id: order.userId }, data: { walletBalance: { increment: order.amount } } });
      }
      if (order.purpose === 'REMEDY_PAYMENT' && order.referenceId) {
        await prisma.remedyQuotation.update({ where: { id: order.referenceId }, data: { status: 'PAID', paidAt: new Date() } });
      }
    }
  }
  res.json({ received: true });
}));

export default router;
