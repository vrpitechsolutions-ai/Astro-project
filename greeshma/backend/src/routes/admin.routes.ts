import { Router } from 'express';
import { z } from 'zod';
import { adminLevelsController } from '../controllers/adminlevels.controller';
import { adminSettingsController } from '../controllers/adminsettings.controller';
import { prisma } from '../config/database.config';
import { authenticate, requireRole } from '../middlewares/auth.middleware';
import { getLevels, getPlatformSettings } from '../services/platform-settings.service';
import { adminUserController } from '../controllers/adminUser.Controller';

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
// ADMIN DASHBOARD STATISTICS
// ======================================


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

// ======================================
// USER MANAGEMENT
// ======================================

// GET - All users and filtered users
router.get('/users', adminUserController.getFilteredUsers);

// GET - Low balance users
router.get('/users/low-balance', adminUserController.getLowBalanceUsers);

// POST - Create a new user
router.post('/users', adminUserController.createUser);

// GET - Individual user details
router.get('/users/:id', adminUserController.getUserById);
// PUT - Update user profile
router.put('/users/:id', adminUserController.updateUser);
// ======================================
// ASTROLOGER MANAGEMENT
// ======================================

router.get('/astrologers', async (_req, res) => {
  const list = await prisma.astrologer.findMany({
    orderBy: { createdAt: 'desc' },
  });

  res.json(list);
});

router.patch('/astrologers/:id/status', async (req, res) => {
  const { status, level } = req.body;

  const astro = await prisma.astrologer.update({
    where: { id: req.params.id },
    data: { status, level },
  });

  res.json(astro);
});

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
// FINANCE / GST REPORT
// ======================================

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


router.get('/settings', adminSettingsController.get);
router.put('/settings', adminSettingsController.update);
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
    return res.status(400).json({ error: 'Invalid promotion decision', details: parsed.error.flatten().fieldErrors });
  }

  const astrologer = await prisma.astrologer.findUnique({ where: { id: req.params.id } });
  if (!astrologer) return res.status(404).json({ error: 'Astrologer not found' });
  if (astrologer.status !== 'ACTIVE' || !astrologer.pendingLevel) {
    return res.status(409).json({ error: 'Astrologer has no pending level promotion' });
  }

  const updated = await prisma.astrologer.update({
    where: { id: astrologer.id },
    data: parsed.data.decision === 'APPROVE'
      ? { level: astrologer.pendingLevel, pendingLevel: null, rejectedPromotionLevel: null }
      : { pendingLevel: null, rejectedPromotionLevel: astrologer.pendingLevel },
  });
  return res.json(updated);

// ======================================
// PLATFORM SETTINGS
// ======================================

router.get('/settings', async (_req, res) => {
  const s = await prisma.platformSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: { id: 'default' },
  });

  res.json(s);
});

router.put('/settings', async (req, res) => {
  const s = await prisma.platformSettings.upsert({
    where: { id: 'default' },
    update: req.body,
    create: { id: 'default', ...req.body },
  });

  res.json(s);

});

// ======================================
// ASTROLOGER RANKING
// ======================================

router.post('/ranking/recompute', async (_req, res) => {

  // 40% engagement + 20% rating + 20% onboarding(profile completeness) + 20% recency
  const [astros, settings, levels] = await Promise.all([
    prisma.astrologer.findMany(),
    getPlatformSettings(),
    getLevels(),
  ]);

  const astros = await prisma.astrologer.findMany();


  for (const a of astros) {
    const engagement = Math.min(a.totalCalls / 100, 1) * 40;
    const rating = (a.rating / 5) * 20;
    const onboarding = (a.name && a.email ? 20 : 10);

    const days = (Date.now() - a.updatedAt.getTime()) /
      (1000 * 60 * 60 * 24);

    const recency = Math.max(0, 20 - days);

    const score = +(engagement + rating + onboarding + recency).toFixed(2);

    const senior = levels.find(level => level.code === 'SENIOR');
   const expert = levels.find(level => level.code === 'EXPERT');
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


    let level = a.level;

    if (score >= 80 && a.rating >= 4.5) {
      level = 'EXPERT';
    } else if (score >= 50) {
      level = 'SENIOR';
    } else {
      level = 'ASSOCIATE';
    }

    await prisma.astrologer.update({
      where: { id: a.id },
      data: { priorityScore: score, level, pendingLevel, rejectedPromotionLevel },
      data: { priorityScore: score, level },
    });
  }

  res.json({
    message: 'Ranking recomputed',
    count: astros.length,
  });
});

export default router;