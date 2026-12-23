import { Router } from 'express';
import { z } from 'zod';
import { adminController } from '../controllers/admin.controller';
import { adminLevelsController } from '../controllers/adminlevels.controller';
import { adminSettingsController } from '../controllers/adminsettings.controller';
import { adminUserController } from '../controllers/adminUser.Controller';
import { prisma } from '../config/database.config';
import { authenticate, requireRole } from '../middlewares/auth.middleware';
import { getLevels, getPlatformSettings } from '../services/platform-settings.service';
import { adminQuotationController } from '../controllers/admin-quotation.controller';

const router = Router();

// Admin authentication
router.use(authenticate, requireRole('ADMIN'));

const promotionDecisionSchema = z.object({
  decision: z.enum(['APPROVE', 'REJECT']),
});

function levelRank(level: 'ASSOCIATE' | 'SENIOR' | 'EXPERT') {
  return level === 'EXPERT' ? 2 : level === 'SENIOR' ? 1 : 0;
}

// ======================================
// ADMIN DASHBOARD & LIVE MONITOR
// ======================================

router.get('/dashboard', adminController.getDashboard);

router.get('/stats', async (_req, res) => {
  const [users, astrologers, consultations, revenue] = await Promise.all([
    prisma.user.count(),
    prisma.astrologer.count(),
    prisma.consultation.count(),
    prisma.walletLedger.aggregate({
      where: { type: 'RECHARGE' },
      _sum: { totalPaid: true, gstAmount: true },
    }),
  ]);

  res.json({
    users,
    astrologers,
    consultations,
    revenueCollected: revenue._sum.totalPaid || 0,
    gstCollected: revenue._sum.gstAmount || 0,
  });
});

router.get('/live-monitor', adminController.getLiveMonitor);
router.get('/live-monitor/:id', adminController.getLiveCallDetails);
router.post('/live-monitor/:id/end', adminController.forceEndLiveCall);

// ======================================
// USER MANAGEMENT
// ======================================

router.get('/users', adminController.listUsers);
router.get('/users/low-balance', adminUserController.getLowBalanceUsers);
router.post('/users', adminUserController.createUser);

router.get('/users/:id/consultations', adminUserController.getUserConsultations);
router.get('/users/:id/transactions', adminUserController.getUserTransactions);
router.get('/users/:id/summaries', adminUserController.getUserSummaries);
router.patch('/users/:id/video-access', adminUserController.updateVideoAccess);
router.patch('/users/:id/status', adminController.updateUserStatus);
router.post('/users/:id/wallet-adjust', adminController.adjustUserWallet);
router.post('/users/:id/wallet-credits', adminUserController.addWalletCredit);

router.get('/users/:id', adminController.getUserDetails);
router.put('/users/:id', adminUserController.updateUser);

// ======================================
// ASTROLOGER MANAGEMENT & VERIFICATION
// ======================================

router.get('/astrologers', adminController.listAstrologers);
router.get('/astrologers/:id', adminController.getAstrologerDetails);
router.patch('/astrologers/:id/status', adminController.updateAstrologerStatus);
router.patch('/astrologers/:id/config', adminController.updateAstrologerConfig);
router.patch('/astrologers/documents/:docId', adminController.reviewAstrologerDocument);

// ======================================
// CONSULTATION MANAGEMENT
// ======================================

router.get('/consultations', async (_req, res) => {
  const list = await prisma.consultation.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: {
      user: {
        select: { name: true, mobile: true },
      },
      astrologer: {
        select: { name: true },
      },
    },
  });

  res.json(list);
});

// ======================================
// FINANCE, PAYOUTS & GST REPORT
// ======================================

router.get('/finance', adminController.getFinance);

router.get('/finance/gst-report', async (_req, res) => {
  const rows = await prisma.walletLedger.findMany({
    where: { type: 'RECHARGE' },
    orderBy: { createdAt: 'desc' },
  });

  const header = 'id,userId,baseAmount,gstAmount,totalPaid,balanceAfter,createdAt';

  const csv = [
    header,
    ...rows.map((r) =>
      [
        r.id,
        r.userId,
        r.baseAmount,
        r.gstAmount,
        r.totalPaid,
        r.balanceAfter,
        r.createdAt.toISOString(),
      ].join(',')
    ),
  ].join('\n');

  res.header('Content-Type', 'text/csv')
    .attachment('gst-report.csv')
    .send(csv);
});

router.get('/payouts', adminController.listPayouts);
router.patch('/payouts/:id', adminController.updatePayoutStatus);

// ======================================
// REMEDIES & SUPPORT TICKETS
// ======================================

router.get('/remedies', adminController.getRemedies);
router.post('/remedies', adminController.createRemedy);
router.patch('/remedies/:id', adminController.updateRemedy);

router.get('/support-tickets', adminController.listSupportTickets);
router.post('/support-tickets/:id/reply', adminController.replySupportTicket);
router.patch('/support-tickets/:id/status', adminController.updateSupportTicketStatus);

// ======================================
// SETTINGS, LEVELS, RANKING & AUDIT LOGS
// ======================================

router.get('/settings', adminController.getSettings);
router.patch('/settings', adminController.updateSettings);
router.put('/settings', adminSettingsController.update);
router.get('/audit-logs', adminController.getAuditLogs);

router.get('/levels', adminLevelsController.get);
router.put('/levels', adminLevelsController.update);

router.get('/levels/promotions', async (_req, res) => {
  const promotions = await prisma.astrologer.findMany({
    where: { status: 'ACTIVE', pendingLevel: { not: null } },
    orderBy: [{ totalCalls: 'desc' }, { rating: 'desc' }],
    select: {
      id: true,
      name: true,
      level: true,
      pendingLevel: true,
      rating: true,
      totalCalls: true,
    },
  });

  return res.json(promotions);
});

router.patch('/levels/promotions/:id', async (req, res) => {
  const parsed = promotionDecisionSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: 'Invalid promotion decision',
      details: parsed.error.flatten().fieldErrors,
    });
  }

  const astrologer = await prisma.astrologer.findUnique({
    where: { id: req.params.id },
  });

  if (!astrologer) {
    return res.status(404).json({ error: 'Astrologer not found' });
  }

  if (astrologer.status !== 'ACTIVE' || !astrologer.pendingLevel) {
    return res.status(409).json({
      error: 'Astrologer has no pending level promotion',
    });
  }

  const updated = await prisma.astrologer.update({
    where: { id: astrologer.id },
    data: parsed.data.decision === 'APPROVE'
      ? {
          level: astrologer.pendingLevel,
          pendingLevel: null,
          rejectedPromotionLevel: null,
        }
      : {
          pendingLevel: null,
          rejectedPromotionLevel: astrologer.pendingLevel,
        },
  });

  return res.json(updated);
});

router.post('/ranking/recompute', async (_req, res) => {
  const [astros, settings, levels] = await Promise.all([
    prisma.astrologer.findMany(),
    getPlatformSettings(),
    getLevels(),
  ]);

  for (const a of astros) {
    const engagement = Math.min(a.totalCalls / 100, 1) * 40;
    const rating = (a.rating / 5) * 20;
    const onboarding = (a.name && a.email ? 20 : 10);

    const days = (Date.now() - a.updatedAt.getTime()) /
      (1000 * 60 * 60 * 24);

    const recency = Math.max(0, 20 - days);
    const score = +(engagement + rating + onboarding + recency).toFixed(2);

    const senior = levels.find((level: any) => level.code === 'SENIOR');
    const expert = levels.find((level: any) => level.code === 'EXPERT');

    const targetLevel = expert && a.totalCalls >= expert.minCalls && a.rating >= expert.minRating
      ? 'EXPERT'
      : senior && a.totalCalls >= senior.minCalls && a.rating >= senior.minRating
        ? 'SENIOR'
        : 'ASSOCIATE';

    let level = a.level;
    let pendingLevel = a.pendingLevel;
    let rejectedPromotionLevel = a.rejectedPromotionLevel;

    if (a.status !== 'ACTIVE' || levelRank(targetLevel) <= levelRank(a.level)) {
      pendingLevel = null;

      if (targetLevel === a.level || levelRank(targetLevel) < levelRank(a.level)) {
        rejectedPromotionLevel = null;
      }
    } else if (settings.promotionRequiresApproval) {
      if (rejectedPromotionLevel && levelRank(targetLevel) < levelRank(rejectedPromotionLevel)) {
        rejectedPromotionLevel = null;
      }

      pendingLevel = rejectedPromotionLevel === targetLevel ? null : targetLevel;
    } else {
      level = targetLevel;
      pendingLevel = null;
      rejectedPromotionLevel = null;
    }

    await prisma.astrologer.update({
      where: { id: a.id },
      data: {
        priorityScore: score,
        level,
        pendingLevel,
        rejectedPromotionLevel,
      },
    });
  }

  res.json({ message: 'Ranking recomputed', count: astros.length });
});

// ======================================
// FINANCE OVERVIEW
// ======================================

router.get('/finance/overview', async (_req, res) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const s = await prisma.consultation.aggregate({
    where: {
      createdAt: { gte: start },
      status: { in: ['ACTIVE', 'COMPLETED'] },
    },
    _sum: {
      baseCharge: true,
      gstAmount: true,
      astrologerEarning: true,
    },
  });

  const base = s._sum.baseCharge ?? 0;
  const gst = s._sum.gstAmount ?? 0;
  const astro = s._sum.astrologerEarning ?? 0;

  res.json({
    astrologers: astro,
    platform: base - astro,
    gst,
    total: base + gst,
  });
});

// ======================================
// ADMIN QUOTATIONS
// ======================================

router.get('/quotations', adminQuotationController.getQuotations);

router.patch(
  '/quotations/:id/status',
  adminQuotationController.updateQuotationStatus
);

export default router;