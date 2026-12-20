import { Router } from 'express';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import astrologerRoutes from './astrologer.routes';
import walletRoutes from './wallet.routes';
import consultationRoutes from './consultation.routes';
import remedyRoutes from './remedy.routes';
import adminRoutes from './admin.routes';

const router = Router();
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/astrologers', astrologerRoutes);
router.use('/wallet', walletRoutes);
router.use('/consultations', consultationRoutes);
router.use('/remedies', remedyRoutes);
router.use('/admin', adminRoutes);
export default router;
