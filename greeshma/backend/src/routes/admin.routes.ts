import { createAdminAuditLog } from '../services/audit.service';
import { Router } from 'express';
import { prisma } from '../config/database.config';
import { authenticate, requireRole } from '../middlewares/auth.middleware';

const router = Router();
router.use(authenticate, requireRole('ADMIN'));

router.get('/stats', async (_req, res) => {
  const [users, astrologers, consultations, revenue] = await Promise.all([
    prisma.user.count(),
    prisma.astrologer.count(),
    prisma.consultation.count(),
    prisma.walletLedger.aggregate({ where: { type: 'RECHARGE' }, _sum: { totalPaid: true, gstAmount: true } }),
  ]);
  res.json({ users, astrologers, consultations, revenueCollected: revenue._sum.totalPaid || 0, gstCollected: revenue._sum.gstAmount || 0 });
});

router.get('/astrologers', async (_req, res) => {
  const list = await prisma.astrologer.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(list);
});

router.get('/applicants/:id', async (req, res, next) => {
  try {
    const applicant = await prisma.astrologer.findUnique({
      where: { id: req.params.id },
      select: {
        id: true,
        name: true,
        experienceYears: true,
        languages: true,
        specialities: true,
        level: true,
        status: true,
        termsAccepted: true,
        city: true,
       rejectedReason: true,
        createdAt: true
      }
    });

    if (!applicant) {
      return res.status(404).json({
        error: 'Applicant not found'
      });
    }

    return res.json(applicant);
  } catch (error) {
    next(error);
  }
});

router.get('/payout-slabs', async (_req, res, next) => {
  try {
    const settings = await prisma.platformSettings.findUnique({
      where: { id: 'default' },
      select: {
        associatePayout: true,
        seniorPayout: true,
        expertPayout: true
      }
    });

    return res.json({
      ASSOCIATE: settings?.associatePayout ?? 4,
      SENIOR: settings?.seniorPayout ?? 5,
      EXPERT: settings?.expertPayout ?? 6
    });
  } catch (error) {
    next(error);
  }
});

router.patch('/astrologers/:id/status', async (req, res, next) => {
  try {
    const { status, level } = req.body;

    if (status === 'ACTIVE') {
      return res.status(400).json({
        error: 'Use the applicant approval endpoint for activation'
      });
    }

    const astro = await prisma.astrologer.update({
      where: { id: req.params.id },
      data: { status, level }
    });

    return res.json(astro);
  } catch (error) {
    next(error);
  }
});

router.get('/consultations', async (_req, res) => {
  const list = await prisma.consultation.findMany({ orderBy: { createdAt: 'desc' }, take: 100, include: { user: { select: { name: true, mobile: true } }, astrologer: { select: { name: true } } } });
  res.json(list);
});

router.get('/finance/gst-report', async (_req, res) => {
  const rows = await prisma.walletLedger.findMany({ where: { type: 'RECHARGE' }, orderBy: { createdAt: 'desc' } });
  const header = 'id,userId,baseAmount,gstAmount,totalPaid,balanceAfter,createdAt';
  const csv = [header, ...rows.map(r => [r.id, r.userId, r.baseAmount, r.gstAmount, r.totalPaid, r.balanceAfter, r.createdAt.toISOString()].join(','))].join('\n');
  res.header('Content-Type', 'text/csv').attachment('gst-report.csv').send(csv);
});

router.get('/settings', async (_req, res) => {
  const s = await prisma.platformSettings.upsert({ where: { id: 'default' }, update: {}, create: { id: 'default' } });
  res.json(s);
});

router.put('/settings', async (req, res, next) => {
  try {
    const weightFields = [
      'ratingWeight',
      'durationWeight',
      'callsWeight',
      'repeatWeight'
    ];

    if (weightFields.some(field => field in req.body)) {
      return res.status(400).json({
        error: 'Use /api/admin/ranking/weights to update ranking weights'
      });
    }

    const s = await prisma.platformSettings.upsert({
      where: { id: 'default' },
      update: req.body,
      create: { id: 'default', ...req.body }
    });

    return res.json(s);
  } catch (error) {
    next(error);
  }
});

router.post('/ranking/recompute', async (req, res, next) => {
  try {
    const actorId = req.user?.id;

    if (!actorId) {
      return res.status(401).json({
        error: 'Unauthorized'
      });
    }

    const count = await prisma.$transaction(async (tx) => {
      const settings = await tx.platformSettings.upsert({
        where: { id: 'default' },
        update: {},
        create: { id: 'default' }
      });

      const astros = await tx.astrologer.findMany({
        where: { status: 'ACTIVE' },
        include: {
          consultations: {
            where: { status: 'COMPLETED' },
            select: { userId: true }
          }
        }
      });

      const clamp = (value: number) =>
        Math.max(0, Math.min(value, 1));

      for (const a of astros) {
        const customers = new Map<string, number>();

        for (const call of a.consultations) {
          customers.set(
            call.userId,
            (customers.get(call.userId) || 0) + 1
          );
        }

        const repeatCustomers = [...customers.values()]
          .filter(count => count > 1).length;

        const repeatRate = customers.size
          ? repeatCustomers / customers.size
          : 0;

        const rating =
          clamp(a.rating / 5) * settings.ratingWeight;

        const duration =
          clamp(a.avgCallMinutes / 8) * settings.durationWeight;

        const calls =
          clamp(a.totalCalls / 100) * settings.callsWeight;

        const repeat =
          repeatRate * settings.repeatWeight;

        const score = Number(
          (rating + duration + calls + repeat).toFixed(2)
        );

        await tx.astrologer.update({
          where: { id: a.id },
          data: { priorityScore: score }
        });
      }

      await createAdminAuditLog({
        actorId,
        action: 'RANKING_RECOMPUTED',
        targetType: 'Ranking',
        metadata: {
          count: astros.length,
          ratingWeight: settings.ratingWeight,
          durationWeight: settings.durationWeight,
          callsWeight: settings.callsWeight,
          repeatWeight: settings.repeatWeight
        }
      }, tx);

      return astros.length;
    });

    return res.json({
      message: 'Ranking recomputed successfully',
      count
    });
  } catch (error) {
    next(error);
  }
});

router.get('/applicants/:id/documents', async (req, res, next) => {
  try {
    const applicant = await prisma.astrologer.findUnique({
      where: { id: req.params.id },
      select: { id: true }
    });

    if (!applicant) {
      return res.status(404).json({
        error: 'Applicant not found'
      });
    }

    const documents = await prisma.astrologerDocument.findMany({
      where: { astrologerId: applicant.id },
      select: {
        id: true,
        type: true,
        url: true,

        status: true,
       note: true,
        reviewedAt: true,
        createdAt: true
      },
      orderBy: { createdAt: 'desc' }
    });
    return res.json(documents);
  } catch (error) {
    next(error);
  }
});

router.patch('/applicants/:id/documents/:documentId', async (req, res, next) => {
  try {
    const { status, rejectionReason } = req.body;
    const actorId = req.user?.id;

    if (!actorId) {
      return res.status(401).json({
        error: 'Unauthorized'
      });
    }

    if (status !== 'APPROVED' && status !== 'REJECTED') {
      return res.status(400).json({
        error: 'Invalid document status'
      });
    }

    if (
      status === 'REJECTED' &&
      (typeof rejectionReason !== 'string' || !rejectionReason.trim())
    ) {
      return res.status(400).json({
        error: 'Rejection reason is required'
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.astrologerDocument.updateMany({
        where: {
          id: req.params.documentId,
          astrologerId: req.params.id,
          astrologer: {
            status: 'PENDING'
          }
        },
        data: {
          status,
          note: status === 'REJECTED'
            ? rejectionReason.trim()
            : null,
          reviewedAt: new Date()
        }
      });

      if (updated.count > 0) {
        await createAdminAuditLog({
          actorId,
          action: status === 'APPROVED'
            ? 'DOCUMENT_APPROVED'
            : 'DOCUMENT_REJECTED',
          targetType: 'AstrologerDocument',
          targetId: req.params.documentId,
          metadata: {
            astrologerId: req.params.id,
            status
          }
        }, tx);
      }

      return updated;
    });

    if (result.count === 0) {
      return res.status(404).json({
        error: 'Document not found or applicant is not pending'
      });
    }

    return res.json({
      message: 'Document status updated successfully',
      status
    });
  } catch (error) {
    next(error);
  }
});

router.post('/applicants/:id/reject', async (req, res, next) => {
  try {
    const { rejectionReason } = req.body;
    const actorId = req.user?.id;

    if (!actorId) {
      return res.status(401).json({
        error: 'Unauthorized'
      });
    }

    if (
      typeof rejectionReason !== 'string' ||
      !rejectionReason.trim()
    ) {
      return res.status(400).json({
        error: 'Rejection reason is required'
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.astrologer.updateMany({
        where: {
          id: req.params.id,
          status: 'PENDING'
        },
        data: {
          status: 'REJECTED',
          rejectedReason: rejectionReason.trim(),
          isOnline: false
        }
      });

      if (updated.count > 0) {
        await createAdminAuditLog({
          actorId,
          action: 'APPLICANT_REJECTED',
          targetType: 'Astrologer',
          targetId: req.params.id
        }, tx);
      }

      return updated;
    });

    if (result.count === 0) {
      return res.status(409).json({
        error: 'Applicant not found or not pending'
      });
    }

    return res.json({
      message: 'Applicant rejected successfully',
      status: 'REJECTED'
    });
  } catch (error) {
    next(error);
  }
});

router.get('/ranking', async (req, res, next) => {
  try {
    const sort = req.query.sort || 'priority';

    if (
      sort !== 'priority' &&
      sort !== 'rating' &&
      sort !== 'calls'
    ) {
      return res.status(400).json({
        error: 'Invalid ranking sort'
      });
    }

    const orderBy =
      sort === 'rating'
        ? { rating: 'desc' as const }
        : sort === 'calls'
          ? { totalCalls: 'desc' as const }
          : { priorityScore: 'desc' as const };

    const astrologers = await prisma.astrologer.findMany({
      where: { status: 'ACTIVE' },
      orderBy: [orderBy, { id: 'asc' }],
      select: {
        id: true,
        name: true,
        level: true,
        rating: true,
        totalCalls: true,
        avgCallMinutes: true,
        priorityScore: true,
        consultations: {
          where: { status: 'COMPLETED' },
          select: { userId: true }
        }
      }
    });

    return res.json(
      astrologers.map((astro, index) => {
        const { consultations, ...profile } = astro;
        const customers = new Map<string, number>();

        for (const call of consultations) {
          customers.set(
            call.userId,
            (customers.get(call.userId) || 0) + 1
          );
        }

        const repeatCustomers = [...customers.values()]
          .filter(count => count > 1).length;

        const repeatPercentage = customers.size
          ? Number(
              ((repeatCustomers / customers.size) * 100)
                .toFixed(2)
            )
          : 0;

        return {
          rank: index + 1,
          ...profile,
          repeatPercentage
        };
      })
    );
  } catch (error) {
    next(error);
  }
});
router.get('/ranking/weights', async (_req, res, next) => {
  try {
    const settings = await prisma.platformSettings.upsert({
      where: { id: 'default' },
      update: {},
      create: { id: 'default' },
      select: {
        ratingWeight: true,
        durationWeight: true,
        callsWeight: true,
        repeatWeight: true
      }
    });

    return res.json(settings);
  } catch (error) {
    next(error);
  }
});

router.put('/ranking/weights', async (req, res, next) => {
  try {
    const actorId = req.user?.id;

    if (!actorId) {
      return res.status(401).json({
        error: 'Unauthorized'
      });
    }

    const {
      ratingWeight,
      durationWeight,
      callsWeight,
      repeatWeight
    } = req.body;

    const weights = [
      ratingWeight,
      durationWeight,
      callsWeight,
      repeatWeight
    ];

    if (weights.some(w =>
      typeof w !== 'number' ||
      !Number.isFinite(w) ||
      w < 0 ||
      w > 100
    )) {
      return res.status(400).json({
        error: 'Each weight must be between 0 and 100'
      });
    }

    const total = weights.reduce((sum, w) => sum + w, 0);

    if (Math.abs(total - 100) > 0.000001) {
      return res.status(400).json({
        error: 'Total weights must equal 100%'
      });
    }

    const data = {
      ratingWeight,
      durationWeight,
      callsWeight,
      repeatWeight
    };

    const settings = await prisma.$transaction(async (tx) => {
      const updated = await tx.platformSettings.upsert({
        where: { id: 'default' },
        update: data,
        create: { id: 'default', ...data },
        select: {
          ratingWeight: true,
          durationWeight: true,
          callsWeight: true,
          repeatWeight: true
        }
      });

      await createAdminAuditLog({
        actorId,
        action: 'RANKING_WEIGHTS_UPDATED',
        targetType: 'PlatformSettings',
        targetId: 'default',
        metadata: data
      }, tx);

      return updated;
    });

    return res.json({
      message: 'Ranking weights updated successfully',
      weights: settings
    });
  } catch (error) {
    next(error);
  }
});

router.get('/ranking/alerts', async (_req, res, next) => {
  try {
    const astrologers = await prisma.astrologer.findMany({
      where: { status: 'ACTIVE' },
      select: {
        id: true,
        name: true,
        rating: true,
        avgCallMinutes: true,
        totalCalls: true
      }
    });

    const alerts = astrologers.flatMap(a => {
      const result = [];

      if (a.rating < 4 && a.totalCalls > 0) {
        result.push({
          astrologerId: a.id,
          name: a.name,
          type: 'LOW_RATING',
          message: 'Rating is below 4 stars',
          value: a.rating
        });
      }

      if (a.avgCallMinutes < 3 && a.totalCalls > 0) {
        result.push({
          astrologerId: a.id,
          name: a.name,
          type: 'SHORT_CALLS',
          message: 'Average call duration is below 3 minutes',
          value: a.avgCallMinutes
        });
      }

      return result;
    });

    return res.json(alerts);
  } catch (error) {
    next(error);
  }
});
router.post('/applicants/:id/approve', async (req, res, next) => {
  try {
    const { level } = req.body;

    if (
      level !== 'ASSOCIATE' &&
      level !== 'SENIOR' &&
      level !== 'EXPERT'
    ) {
      return res.status(400).json({
        error: 'Invalid astrologer level'
      });
    }

    const applicant = await prisma.astrologer.findUnique({
      where: { id: req.params.id },
      include: { documents: true }
    });

    if (!applicant) {
      return res.status(404).json({
        error: 'Applicant not found'
      });
    }

    if (applicant.status !== 'PENDING') {
      return res.status(409).json({
        error: 'Applicant is not pending'
      });
    }

    if (!applicant.termsAccepted) {
      return res.status(400).json({
        error: 'Terms must be accepted'
      });
    }

    const actorId = req.user?.id;

    if (!actorId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.astrologer.updateMany({
        where: {
          id: applicant.id,
          status: 'PENDING',
          termsAccepted: true,
          documents: {
            some: {},
            every: { status: 'APPROVED' }
          }
        },
        data: {
          status: 'ACTIVE',
          level,
          approvedAt: new Date(),
          rejectedReason: null
        }
      });

      if (updated.count > 0) {
        await createAdminAuditLog({
          actorId,
          action: 'APPLICANT_APPROVED',
          targetType: 'Astrologer',
          targetId: applicant.id,
          metadata: { level }
        }, tx);
      }

      return updated;
    });

    if (result.count === 0) {
      return res.status(409).json({
        error: 'Applicant must have verified documents and remain pending'
      });
    }

    return res.json({
      message: 'Applicant approved successfully',
      status: 'ACTIVE',
      level
    });
     } catch (error) {
    next(error);
  }
});

export default router;