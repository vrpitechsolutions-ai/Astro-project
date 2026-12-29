import { Router } from 'express';

import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import astrologerRoutes from './astrologer.routes';
import walletRoutes from './wallet.routes';
import consultationRoutes from './consultation.routes';
import remedyRoutes from './remedy.routes';
import adminRoutes from './admin.routes';
import contentRoutes, {
  configRouter,
  offersRouter,
  realtimeRouter,
} from './content.routes';
import notificationRoutes from './notification.routes';
import supportRoutes from './support.routes';
import paymentRoutes from './payment.routes';
import { authenticate } from '../middlewares/auth.middleware';

import liveCallDetailRouter from '../modules/LiveCallDetails/liveCallDetail.router';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/astrologers', astrologerRoutes);
router.use('/wallet', walletRoutes);
router.use('/consultations', consultationRoutes);
router.use('/remedies', remedyRoutes);
router.use('/admin', adminRoutes);

router.use('/content', contentRoutes);
router.use('/offers', offersRouter);
router.use('/config', configRouter);
router.use('/notifications', notificationRoutes);
router.use('/support', supportRoutes);
router.use('/payments', paymentRoutes);
router.use('/realtime', authenticate, realtimeRouter);

// LIVE CALL DETAILS
router.use('/live-call-details', liveCallDetailRouter);

export default router;