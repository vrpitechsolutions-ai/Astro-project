import { Router } from 'express';
import { z } from 'zod';
import { AstrologerStatus, DocumentType, Prisma } from '@prisma/client';
import { createDocumentPresign, isAllowedCloudFileUrl } from '../services/storage.service';
import { prisma } from '../config/database.config';
import { authenticate, requireRole } from '../middlewares/auth.middleware';
import {
  asyncRoute,
  cursorWhere,
  paginated,
  parseBody,
  parsePagination,
} from '../lib/http';
import { listNotifications } from '../services/notification.service';
import { emitToRole } from '../sockets/realtime';

const router = Router();

function card(a: any) {
  return {
    id: a.id,
    expertId: a.expertId,
    name: a.name,
    avatarUrl: a.avatarUrl,
    bio: a.bio,
    city: a.city,
    state: a.state,
    level: a.level,
    rating: a.rating,
    totalCalls: a.totalCalls,
    avgCallMinutes: a.avgCallMinutes,
    experienceYears: a.experienceYears,
    languages: a.languages || [],
    specialities: a.specialities || [],
    price: a.consultationRatePerMin,
    consultationRatePerMin: a.consultationRatePerMin,
    chatRatePerMin: a.chatRatePerMin,
    videoRatePerMin: a.videoRatePerMin,
    online: a.isOnline,
    isOnline: a.isOnline,
    isBusy: a.isBusy,
    audioEnabled: a.audioEnabled,
    chatEnabled: a.chatEnabled,
    videoEnabled: a.videoEnabled,
    breakUntil: a.breakUntil,
    priorityScore: a.priorityScore,
    bankOrUpi: a.bankOrUpi,
    createdAt: a.createdAt,
    availability: {
      online: a.isOnline,
      audio: a.audioEnabled,
      chat: a.chatEnabled,
      video: a.videoEnabled,
      breakUntil: a.breakUntil,
    },
  };
}

const patchMeSchema = z.object({
  name: z.string().min(1).optional(),
  bio: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  avatarUrl: z.string().optional(),
  languages: z.array(z.string()).optional(),
  specialities: z.array(z.string()).optional(),
  experienceYears: z.coerce.number().min(0).optional(),
  consultationRatePerMin: z.coerce.number().min(0).optional(),
  chatRatePerMin: z.coerce.number().min(0).optional(),
  videoRatePerMin: z.coerce.number().min(0).optional(),
  bankOrUpi: z.string().optional(),
});

const availabilitySchema = z.object({
  online: z.boolean().optional(),
  audio: z.boolean().optional(),
  chat: z.boolean().optional(),
  video: z.boolean().optional(),
  schedule: z.array(z.object({
    day: z.coerce.number().int().min(0).max(6),
    start: z.string(),
    end: z.string(),
    enabled: z.boolean().optional(),
  })).optional(),
});

const approvalSchema = z.object({
  status: z.nativeEnum(AstrologerStatus).refine(
    (status) =>
      status === AstrologerStatus.ACTIVE ||
      status === AstrologerStatus.REJECTED,
    { message: 'Status must be ACTIVE or REJECTED' }
  ),
});

function rangeStart(range?: string) {
  const days =
    range === '24h' ? 1 :
    range === '7d' ? 7 :
    range === '90d' ? 90 : 30;

  return new Date(Date.now() - days * 86400 * 1000);
}

// GET ACTIVE ASTROLOGERS
router.get('/', asyncRoute(async (req, res) => {
  const { limit, cursor } = parsePagination(req.query, 20, 100);

  const q =
    typeof req.query.q === 'string' && req.query.q.trim()
      ? req.query.q.trim()
      : undefined;

  const specialty =
    typeof req.query.specialty === 'string' && req.query.specialty.trim()
      ? req.query.specialty.trim()
      : undefined;

  const language =
    typeof req.query.language === 'string' && req.query.language.trim()
      ? req.query.language.trim()
      : undefined;

  const onlineOnly =
    req.query.onlineOnly === 'true' || req.query.onlineOnly === '1';

  const where: Prisma.AstrologerWhereInput = {
    status: 'ACTIVE',
    ...(cursorWhere(cursor) || {}),
    ...(onlineOnly ? { isOnline: true } : {}),
    ...(q ? {
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { bio: { contains: q, mode: 'insensitive' } },
      ],
    } : {}),
    ...(specialty ? { specialities: { has: specialty } } : {}),
    ...(language ? { languages: { has: language } } : {}),
  };

  const items = await prisma.astrologer.findMany({
    where,
    orderBy: [
      { isOnline: 'desc' },
      { priorityScore: 'desc' },
      { createdAt: 'desc' },
    ],
    take: limit,
  });

  res.json(paginated(items.map(card), limit));
}));

// GET ASTROLOGER PROFILE
router.get('/me', authenticate, requireRole('ASTROLOGER'), asyncRoute(async (req, res) => {
  const astro = await prisma.astrologer.findUnique({
    where: { id: req.user!.id },
    include: { availabilitySlots: true },
  });

  if (!astro) {
    return res.status(404).json({ error: 'Astrologer not found' });
  }

  res.json({
    ...card(astro),
    email: astro.email,
    mobile: astro.mobile,
    status: astro.status,
    termsAccepted: astro.termsAccepted,
    isFirstCallDone: astro.isFirstCallDone,
    schedule: astro.availabilitySlots,
  });
}));

// UPDATE ASTROLOGER PROFILE
router.patch('/me', authenticate, requireRole('ASTROLOGER'), asyncRoute(async (req, res) => {
  const input = parseBody(patchMeSchema, req.body);

  const astro = await prisma.astrologer.update({
    where: { id: req.user!.id },
    data: input,
    include: { availabilitySlots: true },
  });

  res.json({
    ...card(astro),
    email: astro.email,
    mobile: astro.mobile,
    status: astro.status,
    termsAccepted: astro.termsAccepted,
    isFirstCallDone: astro.isFirstCallDone,
    schedule: astro.availabilitySlots,
  });
}));

// GET ASTROLOGER AVAILABILITY
router.get('/me/availability', authenticate, requireRole('ASTROLOGER'), asyncRoute(async (req, res) => {
  const astro = await prisma.astrologer.findUnique({
    where: { id: req.user!.id },
    include: {
      availabilitySlots: {
        where: { enabled: true },
        orderBy: { day: 'asc' },
      },
    },
  });

  if (!astro) {
    return res.status(404).json({ error: 'Astrologer not found' });
  }

  res.json({
    online: astro.isOnline,
    audio: astro.audioEnabled,
    chat: astro.chatEnabled,
    video: astro.videoEnabled,
    breakUntil: astro.breakUntil,
    schedule: astro.availabilitySlots,
  });
}));

// UPDATE ASTROLOGER AVAILABILITY
router.patch('/me/availability', authenticate, requireRole('ASTROLOGER'), asyncRoute(async (req, res) => {
  const input = parseBody(availabilitySchema, req.body);

  const data: Prisma.AstrologerUpdateInput = {};

  if (input.online !== undefined) data.isOnline = input.online;
  if (input.audio !== undefined) data.audioEnabled = input.audio;
  if (input.chat !== undefined) data.chatEnabled = input.chat;
  if (input.video !== undefined) data.videoEnabled = input.video;
  if (input.online === true) data.breakUntil = null;

  const astro = await prisma.astrologer.update({
    where: { id: req.user!.id },
    data,
  });

  if (input.schedule) {
    await prisma.astrologerAvailabilitySlot.deleteMany({
      where: { astrologerId: req.user!.id },
    });

    await prisma.astrologerAvailabilitySlot.createMany({
      data: input.schedule.map((s) => ({
        astrologerId: req.user!.id,
        day: s.day,
        startTime: s.start,
        endTime: s.end,
        enabled: s.enabled !== false,
      })),
    });
  }

  emitToRole('USER', 'astrologer.availability.updated', {
    astrologerId: astro.id,
    online: astro.isOnline,
    audio: astro.audioEnabled,
    chat: astro.chatEnabled,
    video: astro.videoEnabled,
  });

  res.json({
    online: astro.isOnline,
    audio: astro.audioEnabled,
    chat: astro.chatEnabled,
    video: astro.videoEnabled,
    breakUntil: astro.breakUntil,
    schedule: await prisma.astrologerAvailabilitySlot.findMany({
      where: { astrologerId: astro.id, enabled: true },
    }),
  });
}));

// ASTROLOGER BREAK
router.post('/me/break', authenticate, requireRole('ASTROLOGER'), asyncRoute(async (req, res) => {
  const minutes = Math.min(240, Math.max(1, Number(req.body?.minutes) || 15));
  const breakUntil = new Date(Date.now() + minutes * 60000);

  const astro = await prisma.astrologer.update({
    where: { id: req.user!.id },
    data: { isOnline: false, breakUntil },
    include: { availabilitySlots: { where: { enabled: true } } },
  });

  res.json({
    online: astro.isOnline,
    audio: astro.audioEnabled,
    chat: astro.chatEnabled,
    video: astro.videoEnabled,
    breakUntil: astro.breakUntil,
    schedule: astro.availabilitySlots,
  });
}));

// ASTROLOGER PERFORMANCE
router.get('/me/performance', authenticate, requireRole('ASTROLOGER'), asyncRoute(async (req, res) => {
  const range = typeof req.query.range === 'string' ? req.query.range : '7d';
  const since = rangeStart(range);

  const [astro, completed, ratings] = await Promise.all([
    prisma.astrologer.findUnique({ where: { id: req.user!.id } }),
    prisma.consultation.findMany({
      where: {
        astrologerId: req.user!.id,
        status: 'COMPLETED',
        endedAt: { gte: since },
      },
      select: {
        astrologerEarning: true,
        durationSeconds: true,
        rating: true,
        isSolved: true,
      },
    }),
    prisma.consultation.aggregate({
      where: {
        astrologerId: req.user!.id,
        rating: { not: null },
      },
      _avg: { rating: true },
      _count: { rating: true },
    }),
  ]);

  if (!astro) {
    return res.status(404).json({ error: 'Astrologer not found' });
  }

  const minutes = completed.reduce((s, c) => s + c.durationSeconds, 0) / 60;

  res.json({
    range,
    totalCalls: completed.length,
    lifetimeCalls: astro.totalCalls,
    totalMinutes: Math.round(minutes),
    avgCallMinutes: completed.length
      ? +(minutes / completed.length).toFixed(1)
      : astro.avgCallMinutes,
    rating: astro.rating,
    ratingCount: ratings._count.rating || 0,
    totalEarnings: +completed.reduce((s, c) => s + c.astrologerEarning, 0).toFixed(2),
    solvedPercent: completed.length
      ? Math.round((completed.filter((c) => c.isSolved).length / completed.length) * 100)
      : 0,
    priorityScore: astro.priorityScore,
    level: astro.level,
    isFirstCallDone: astro.isFirstCallDone,
  });
}));

// ASTROLOGER EARNINGS
router.get('/me/earnings', authenticate, requireRole('ASTROLOGER'), asyncRoute(async (req, res) => {
  const range = typeof req.query.range === 'string' ? req.query.range : '30d';
  const since = rangeStart(range);

  const [completed, allCompleted] = await Promise.all([
    prisma.consultation.findMany({
      where: {
        astrologerId: req.user!.id,
        status: 'COMPLETED',
        endedAt: { gte: since },
      },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true } } },
    }),
    prisma.consultation.findMany({
      where: {
        astrologerId: req.user!.id,
        status: 'COMPLETED',
      },
      select: { astrologerEarning: true, endedAt: true },
    }),
  ]);

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const total = +completed.reduce((s, c) => s + c.astrologerEarning, 0).toFixed(2);

  res.json({
    range,
    total,
    lifetimeTotal: +allCompleted.reduce((s, c) => s + c.astrologerEarning, 0).toFixed(2),
    today: +allCompleted
      .filter((c) => c.endedAt && c.endedAt >= todayStart)
      .reduce((s, c) => s + c.astrologerEarning, 0).toFixed(2),
    count: completed.length,
    consultations: completed,
  });
}));

// ASTROLOGER PAYOUTS
router.get('/me/payouts', authenticate, requireRole('ASTROLOGER'), asyncRoute(async (req, res) => {
  const { limit, cursor } = parsePagination(req.query, 20, 100);

  const items = await prisma.payout.findMany({
    where: {
      astrologerId: req.user!.id,
      ...(cursorWhere(cursor) || {}),
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });

  res.json(paginated(items, limit));
}));

// PAYOUT STATEMENT
router.get('/me/payouts/:id/statement', authenticate, requireRole('ASTROLOGER'), asyncRoute(async (req, res) => {
  const payout = await prisma.payout.findFirst({
    where: {
      id: req.params.id,
      astrologerId: req.user!.id,
    },
  });

  if (!payout) {
    return res.status(404).json({ error: 'Payout not found' });
  }

  const consultations = await prisma.consultation.findMany({
    where: {
      astrologerId: req.user!.id,
      status: 'COMPLETED',
      endedAt: {
        gte: payout.periodFrom,
        lte: payout.periodTo,
      },
    },
    orderBy: { endedAt: 'desc' },
    select: {
      id: true,
      endedAt: true,
      durationSeconds: true,
      astrologerEarning: true,
      baseCharge: true,
      mode: true,
    },
  });

  res.json({
    payout,
    consultations,
    totalConsultations: consultations.length,
    totalEarned: +consultations.reduce((s, c) => s + c.astrologerEarning, 0).toFixed(2),
  });
}));

// ASTROLOGER NOTIFICATIONS
router.get('/me/notifications', authenticate, requireRole('ASTROLOGER'), asyncRoute(async (req, res) => {
  res.json(await listNotifications(req.user!.id, 'ASTROLOGER', req.query));
}));

// MARK ALL NOTIFICATIONS AS READ
router.post('/me/notifications/read-all', authenticate, requireRole('ASTROLOGER'), asyncRoute(async (req, res) => {
  await prisma.notification.updateMany({
    where: {
      principalId: req.user!.id,
      role: 'ASTROLOGER',
      read: false,
    },
    data: { read: true },
  });

  res.json({ unreadCount: 0 });
}));

// ADMIN: APPROVE OR REJECT ASTROLOGER
router.patch('/:id/approval', authenticate, requireRole('ADMIN'), asyncRoute(async (req, res) => {
  const { status } = parseBody(approvalSchema, req.body);

  const existing = await prisma.astrologer.findUnique({
    where: { id: req.params.id },
  });

  if (!existing) {
    return res.status(404).json({
      error: 'Astrologer application not found',
    });
  }

  const updated = await prisma.astrologer.update({
    where: { id: req.params.id },
    data: { status },
  });

  res.json({
    success: true,
    message:
      status === AstrologerStatus.ACTIVE
        ? 'Astrologer approved successfully'
        : 'Astrologer application rejected',
    astrologer: updated,
  });
}));

// ASTROLOGER REVIEWS
router.get('/:id/reviews', asyncRoute(async (req, res) => {
  const { limit } = parsePagination(req.query, 20, 100);

  const items = await prisma.consultation.findMany({
    where: {
      astrologerId: req.params.id,
      rating: { not: null },
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
    select: {
      id: true,
      rating: true,
      review: true,
      createdAt: true,
      mode: true,
      user: { select: { name: true } },
    },
  });

  res.json({
    items: items.map((r) => ({
      id: r.id,
      rating: r.rating,
      review: r.review,
      userName: r.user?.name || 'Anonymous',
      createdAt: r.createdAt,
      mode: r.mode,
    })),
  });
}));

// GET ASTROLOGER DETAILS
router.get('/:id', asyncRoute(async (req, res) => {
  const astro = await prisma.astrologer.findUnique({
    where: { id: req.params.id },
    include: {
      availabilitySlots: { where: { enabled: true } },
      documents: {
        select: { type: true, status: true, url: true },
      },
    },
  });

  if (!astro || astro.status !== 'ACTIVE') {
    return res.status(404).json({ error: 'Astrologer not found' });
  }

  const reviews = await prisma.consultation.findMany({
    where: {
      astrologerId: astro.id,
      rating: { not: null },
    },
    orderBy: { createdAt: 'desc' },
    take: 5,
    select: {
      id: true,
      rating: true,
      review: true,
      createdAt: true,
      user: { select: { name: true } },
    },
  });

  res.json({
    ...card(astro),
    availability: {
      online: astro.isOnline,
      audio: astro.audioEnabled,
      chat: astro.chatEnabled,
      video: astro.videoEnabled,
      breakUntil: astro.breakUntil,
      schedule: astro.availabilitySlots,
    },
    reviews: reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      review: r.review,
      userName: r.user?.name || 'Anonymous',
      createdAt: r.createdAt,
    })),
  });
}));

// SUBMIT ASTROLOGER APPLICATION
router.post('/apply', asyncRoute(async (req, res) => {
  const {
    mobile,
    name,
    email,
    experienceYears,
    languages,
    specialities,
  } = req.body;

  if (!mobile || !name) {
    return res.status(400).json({
      error: 'Mobile and name required',
    });
  }

  const existing = await prisma.astrologer.findUnique({
    where: { mobile },
  });

  if (existing) {
    return res.status(409).json({
      error: 'An astrologer application already exists',
    });
  }

  const astro = await prisma.astrologer.create({
    data: {
      mobile,
      name,
      email,
      experienceYears: experienceYears || 1,
      languages: languages || ['English', 'Hindi'],
      specialities: specialities || ['Vedic'],
      status: AstrologerStatus.PENDING,
    },
  });

  res.status(201).json({
    message: 'Application submitted. Wait for admin approval.',
    astrologer: astro,
  });
}));

const VALID_DOCUMENT_TYPES = new Set<string>(Object.values(DocumentType));

router.get('/me/documents', authenticate, requireRole('ASTROLOGER'), asyncRoute(async (req, res) => {
  const astrologerId = req.user!.id;
  const documents = await prisma.astrologerDocument.findMany({
    where: { astrologerId },
    orderBy: { createdAt: 'desc' },
  });
  return res.json({ documents });
}));

router.post('/me/documents/presign', authenticate, requireRole('ASTROLOGER'), asyncRoute(async (req, res) => {
  const astrologerId = req.user!.id;
  const { type, fileName, mimeType, fileSizeBytes } = req.body ?? {};

  if (!type || typeof type !== 'string' || !VALID_DOCUMENT_TYPES.has(type)) {
    return res.status(400).json({ error: 'Invalid document type.' });
  }
  if (!fileName || typeof fileName !== 'string') {
    return res.status(400).json({ error: 'fileName is required.' });
  }
  if (!mimeType || typeof mimeType !== 'string') {
    return res.status(400).json({ error: 'mimeType is required.' });
  }

  try {
    const presign = createDocumentPresign({
      astrologerId,
      documentType: type,
      fileName,
      mimeType,
      fileSizeBytes: Number(fileSizeBytes),
    });
    return res.json(presign);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to generate upload URL.';
    const status = message.includes('not configured') ? 503 : 400;
    return res.status(status).json({ error: message });
  }
}));

router.post('/me/documents', authenticate, requireRole('ASTROLOGER'), asyncRoute(async (req, res) => {
  const astrologerId = req.user!.id;
  const { type, url } = req.body ?? {};

  if (!type || typeof type !== 'string' || !VALID_DOCUMENT_TYPES.has(type)) {
    return res.status(400).json({ error: 'Invalid document type.' });
  }
  if (!url || typeof url !== 'string' || !isAllowedCloudFileUrl(url)) {
    return res.status(400).json({ error: 'Invalid or unauthorized cloud document URL.' });
  }

  const document = await prisma.$transaction(async (tx) => {
    const existing = await tx.astrologerDocument.findFirst({
      where: {
        astrologerId,
        type: type as DocumentType,
        status: { in: ['PENDING', 'REJECTED'] },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (existing) {
      return tx.astrologerDocument.update({
        where: { id: existing.id },
        data: { url, status: 'PENDING', note: null },
      });
    }

    return tx.astrologerDocument.create({
      data: {
        astrologerId,
        type: type as DocumentType,
        url,
        status: 'PENDING',
      },
    });
  });

  return res.status(201).json({ document });
}));

export default router;