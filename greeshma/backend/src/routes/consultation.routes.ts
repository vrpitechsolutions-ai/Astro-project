import { Router } from 'express';
import { z } from 'zod';
import {
  ConsultationMode,
  ConsultationStatus,
  Prisma,
  Role,
} from '@prisma/client';

import { prisma } from '../config/database.config';
import { authenticate, requireRole } from '../middlewares/auth.middleware';
import {
  HttpError,
  asyncRoute,
  cursorWhere,
  paginated,
  parseBody,
  parsePagination,
} from '../lib/http';
import { assertConsultationAccess } from '../services/principal.service';
import { gstFor, rateForMode, round2 } from '../lib/money';
import { createNotification } from '../services/notification.service';
import {
  emitToConsultation,
  emitToPrincipal,
  emitToRole,
} from '../sockets/realtime';
import { getLevels } from '../services/platform-settings.service';
import { aiProvider, callProvider } from '../providers';

const router = Router();

function payoutPerMin(
  level: string,
  levels: Awaited<ReturnType<typeof getLevels>>,
) {
  return (
    levels.find((item) => item.code === level)?.payoutPerMin ??
    levels.find((item) => item.code === 'ASSOCIATE')?.payoutPerMin ??
    0
  );
}

const createSchema = z.object({
  astrologerId: z.string().min(1),
  mode: z.enum(['AUDIO', 'CHAT', 'VIDEO']).default('AUDIO'),
  topic: z.string().optional(),
});

const messageSchema = z.object({
  body: z.string().min(1),
  type: z.enum(['TEXT', 'IMAGE', 'SYSTEM']).default('TEXT'),
});

const rateSchema = z.object({
  rating: z.coerce.number().min(1).max(5),
  review: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

const summarySchema = z.object({
  aiSummary: z.string(),
  category: z.string().optional(),
  isSolved: z.boolean().optional(),
  astrologerNotes: z.string().optional(),
});

const generateSummarySchema = z.object({
  text: z.string().min(1).optional(),
  category: z.string().optional(),
});

const noteSchema = z.object({
  remedyType: z.string().min(1),
  body: z.string().min(1),
});

const activeInclude = {
  user: {
    select: {
      id: true,
      name: true,
      mobile: true,
      dob: true,
      birthTime: true,
      birthPlace: true,
      kundaliJson: true,
      shaniDetails: true,
      walletBalance: true,
      isNewUserOffer: true,
    },
  },
  astrologer: {
    select: {
      id: true,
      name: true,
      level: true,
      rating: true,
      consultationRatePerMin: true,
      chatRatePerMin: true,
      videoRatePerMin: true,
    },
  },
};

async function settings() {
  return prisma.platformSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: { id: 'default' },
  });
}

function presentation(c: any) {
  return {
    ...c,
    astrologerName: c.astrologer?.name,
    userName: c.user?.name,
  };
}

export async function settleConsultation(
  id: string,
  endReason = 'USER_ENDED',
) {
  const c = await prisma.consultation.findUnique({
    where: { id },
    include: {
      astrologer: true,
      user: true,
    },
  });

  if (!c) {
    throw new HttpError(404, 'Consultation not found');
  }

  if (c.status !== 'ACTIVE') {
    throw new HttpError(400, 'Consultation is not active');
  }

  const s = await settings();
  const end = new Date();

  const seconds = Math.max(
    60,
    Math.floor(
      (end.getTime() -
        (c.startedAt?.getTime() || c.requestedAt.getTime())) /
        1000,
    ),
  );

  const minutes = Math.max(1, Math.ceil(seconds / 60));
  const rate =
    c.ratePerMin || rateForMode(c.astrologer, c.mode as ConsultationMode);

  let baseCharge: number;
  let offerApplied = false;

  if (c.user.isNewUserOffer) {
    baseCharge = s.newUserOfferPrice;
    offerApplied = true;

    await prisma.user.update({
      where: { id: c.userId },
      data: { isNewUserOffer: false },
    });
  } else {
    baseCharge = round2(minutes * rate);
  }

  const gstAmount = gstFor(baseCharge, s.gstPercent);
  const total = round2(baseCharge + gstAmount);

  const levels = await getLevels();
  const perMin = payoutPerMin(c.astrologer.level, levels);

  let astrologerEarning = round2(minutes * perMin);
  let firstCallBonus = 0;

  if (!c.astrologer.isFirstCallDone) {
    const guaranteed = Math.max(
      astrologerEarning,
      s.firstCallGuarantee,
    );

    firstCallBonus = round2(guaranteed - astrologerEarning);
    astrologerEarning = guaranteed;

    await prisma.astrologer.update({
      where: { id: c.astrologerId },
      data: { isFirstCallDone: true },
    });
  }

  const newBalance = round2(c.user.walletBalance - total);

  await prisma.user.update({
    where: { id: c.userId },
    data: { walletBalance: newBalance },
  });

  await prisma.walletLedger.create({
    data: {
      userId: c.userId,
      type: 'CONSULTATION_DEBIT',
      direction: 'DEBIT',
      baseAmount: baseCharge,
      gstAmount,
      totalPaid: total,
      balanceAfter: newBalance,
      sourceType: 'CONSULTATION',
      sourceId: c.id,
      referenceId: c.id,
      description: `${c.mode} consultation ${minutes} min${
        offerApplied ? ' (first-call offer)' : ''
      }`,
    },
  });

  await prisma.walletLedger.create({
    data: {
      userId: c.userId,
      type: 'ASTROLOGER_CREDIT',
      direction: 'DEBIT',
      baseAmount: astrologerEarning,
      gstAmount: 0,
      totalPaid: astrologerEarning,
      balanceAfter: newBalance,
      sourceType: 'CONSULTATION',
      sourceId: c.id,
      referenceId: c.id,
      description: `Astrologer payout (${c.astrologer.level})`,
    },
  });

  const updated = await prisma.consultation.update({
    where: { id: c.id },
    data: {
      status: 'COMPLETED',
      endedAt: end,
      endReason,
      durationSeconds: seconds,
      billingSeconds: seconds,
      baseCharge,
      gstAmount,
      astrologerEarning,
      offerApplied,
    },
    include: activeInclude,
  });

  await prisma.astrologer.update({
    where: { id: c.astrologerId },
    data: { totalCalls: { increment: 1 } },
  });

  emitToConsultation(c.id, 'consultation.ended', updated);

  emitToPrincipal('USER', c.userId, 'wallet.updated', {
    balance: newBalance,
  });

  emitToRole('ASTROLOGER', 'consultation.queue.updated', {
    consultationId: c.id,
  });

  await createNotification({
    principalId: c.userId,
    role: 'USER',
    type: 'CONSULTATION_ENDED',
    title: 'Consultation completed',
    body: `${c.astrologer.name} · ${minutes} min · Rs ${total}`,
    data: { consultationId: c.id },
  });

  await createNotification({
    principalId: c.astrologerId,
    role: 'ASTROLOGER',
    type: 'PAYOUT',
    title: 'Session payout credited',
    body: `Earned Rs ${astrologerEarning} for ${minutes} min`,
    data: { consultationId: c.id },
  });

  return {
    consultation: updated,
    minutes,
    seconds,
    rate,
    baseCharge,
    gstAmount,
    total,
    astrologerEarning,
    firstCallBonus,
    offerApplied,
    message: 'Call ended. Kundali and AI summary auto-hidden.',
  };
}

// CREATE CONSULTATION
router.post(
  '/',
  authenticate,
  requireRole('USER'),
  asyncRoute(async (req, res) => {
    const input = parseBody(createSchema, req.body);
    const s = await settings();

    const astro = await prisma.astrologer.findUnique({
      where: { id: input.astrologerId },
    });

    if (!astro || astro.status !== 'ACTIVE') {
      return res.status(400).json({
        error: 'Astrologer not available',
      });
    }

    if (input.mode === 'VIDEO' && !astro.videoEnabled) {
      return res.status(400).json({
        error: 'Video consultations are not enabled for this astrologer',
      });
    }

    if (input.mode === 'AUDIO' && !astro.audioEnabled) {
      return res.status(400).json({
        error: 'Audio consultations are not enabled for this astrologer',
      });
    }

    if (input.mode === 'CHAT' && !astro.chatEnabled) {
      return res.status(400).json({
        error: 'Chat consultations are not enabled for this astrologer',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const minRequired = user.isNewUserOffer
      ? 0
      : Math.min(10, rateForMode(astro, input.mode));

    if (user.walletBalance < minRequired) {
      return res.status(402).json({
        error: 'Insufficient balance. Please recharge.',
      });
    }

    const consultation = await prisma.consultation.create({
      data: {
        userId: user.id,
        astrologerId: astro.id,
        mode: input.mode,
        topic: input.topic,
        status: 'RINGING',
        ratePerMin: user.isNewUserOffer
          ? s.newUserOfferPrice
          : rateForMode(astro, input.mode),
        offerApplied: user.isNewUserOffer,
        chatRoomId: `consultation:${user.id}:${astro.id}`,
      },
      include: activeInclude,
    });

    emitToPrincipal(
      'ASTROLOGER',
      astro.id,
      'consultation.incoming',
      presentation(consultation),
    );

    emitToRole('ASTROLOGER', 'consultation.queue.updated', {
      consultationId: consultation.id,
    });

    await createNotification({
      principalId: astro.id,
      role: 'ASTROLOGER',
      type: 'CONSULTATION_INCOMING',
      title: `Incoming ${input.mode.toLowerCase()} call`,
      body: `${user.name || user.mobile} · Topic: ${
        input.topic || 'General'
      }`,
      data: { consultationId: consultation.id },
    });

    res.status(201).json(presentation(consultation));
  }),
);

// START CONSULTATION DIRECTLY
router.post(
  '/start',
  authenticate,
  requireRole('USER'),
  asyncRoute(async (req, res) => {
    const input = parseBody(createSchema, req.body);
    const s = await settings();

    const astro = await prisma.astrologer.findUnique({
      where: { id: input.astrologerId },
    });

    if (!astro || astro.status !== 'ACTIVE') {
      return res.status(400).json({
        error: 'Astrologer not available',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (input.mode === 'VIDEO' && !user.isSpecialVideo) {
      return res.status(403).json({
        error: 'Video access is not enabled for this user',
      });
    }

    if (input.mode === 'VIDEO' && !astro.videoEnabled) {
      return res.status(400).json({
        error: 'Video consultation is not available for this astrologer',
      });
    }

    if (input.mode === 'AUDIO' && !astro.audioEnabled) {
      return res.status(400).json({
        error: 'Audio consultation is not available for this astrologer',
      });
    }

    if (input.mode === 'CHAT' && !astro.chatEnabled) {
      return res.status(400).json({
        error: 'Chat consultation is not available for this astrologer',
      });
    }

    if (
      !user.isNewUserOffer &&
      user.walletBalance < rateForMode(astro, input.mode)
    ) {
      return res.status(402).json({
        error: 'Insufficient balance. Please recharge.',
      });
    }

    const now = new Date();

    const consultation = await prisma.consultation.create({
      data: {
        userId: user.id,
        astrologerId: astro.id,
        mode: input.mode,
        topic: input.topic,
        status: 'ACTIVE',
        requestedAt: now,
        acceptedAt: now,
        startedAt: now,
        ratePerMin: user.isNewUserOffer
          ? s.newUserOfferPrice
          : rateForMode(astro, input.mode),
        offerApplied: user.isNewUserOffer,
        chatRoomId: `consultation:${user.id}:${astro.id}`,
      },
      include: activeInclude,
    });

    emitToConsultation(
      consultation.id,
      'consultation.connected',
      presentation(consultation),
    );

    res.status(201).json({
      consultation: presentation(consultation),
      message:
        'Consultation started. Billing runs per-minute; kundali/summary visible only while ACTIVE.',
    });
  }),
);

// ASTROLOGER QUEUE
router.get(
  '/queue',
  authenticate,
  requireRole('ASTROLOGER'),
  asyncRoute(async (req, res) => {
    const items = await prisma.consultation.findMany({
      where: {
        astrologerId: req.user!.id,
        status: 'RINGING',
      },
      orderBy: { requestedAt: 'asc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            mobile: true,
            isNewUserOffer: true,
          },
        },
      },
    });

    res.json({ items: items.map(presentation) });
  }),
);

// GET ACTIVE CONSULTATION
router.get(
  '/active',
  authenticate,
  asyncRoute(async (req, res) => {
    if (req.user!.role === 'ADMIN') {
      return res.status(403).json({
        error: 'Forbidden: insufficient permissions',
      });
    }

    const where =
      req.user!.role === 'ASTROLOGER'
        ? {
            astrologerId: req.user!.id,
            status: 'ACTIVE' as const,
          }
        : {
            userId: req.user!.id,
            status: 'ACTIVE' as const,
          };

    const consultation = await prisma.consultation.findFirst({
      where,
      include: activeInclude,
      orderBy: { createdAt: 'desc' },
    });

    if (!consultation) {
      return res.json(null);
    }

    const pastSummaries =
      req.user!.role === 'ASTROLOGER'
        ? await prisma.consultation.findMany({
            where: {
              userId: consultation.userId,
              status: 'COMPLETED',
              aiSummary: { not: null },
              id: { not: consultation.id },
            },
            orderBy: { createdAt: 'desc' },
            take: 5,
            select: {
              id: true,
              aiSummary: true,
              category: true,
              isSolved: true,
              createdAt: true,
              astrologer: {
                select: { name: true },
              },
            },
          })
        : [];

    res.json({
      ...presentation(consultation),
      pastSummaries,
    });
  }),
);

// GET CONSULTATIONS
router.get(
  '/',
  authenticate,
  asyncRoute(async (req, res) => {
    const { limit, cursor } = parsePagination(req.query, 20, 100);

    const status =
      typeof req.query.status === 'string' && req.query.status
        ? req.query.status
        : undefined;

    const type =
      typeof req.query.type === 'string' && req.query.type
        ? req.query.type.toUpperCase()
        : undefined;

    const where: Prisma.ConsultationWhereInput = {
      ...(req.user!.role === 'ASTROLOGER'
        ? { astrologerId: req.user!.id }
        : { userId: req.user!.id }),
      ...(cursorWhere(cursor) || {}),
      ...(status
        ? { status: status as ConsultationStatus }
        : {}),
      ...(type && ['AUDIO', 'CHAT', 'VIDEO'].includes(type)
        ? { mode: type as ConsultationMode }
        : {}),
    };

    const pageItems = await prisma.consultation.findMany({
      where,
      orderBy: [
        { createdAt: 'desc' },
        { id: 'desc' },
      ],
      take: limit + 1,
      include: {
        astrologer: {
          select: {
            name: true,
            level: true,
            avatarUrl: true,
          },
        },
        user: {
          select: { name: true },
        },
      },
    });

    const hasMore = pageItems.length > limit;
    const items = pageItems.slice(0, limit);
    const nextCursor = hasMore
      ? paginated(items.map(presentation), limit).nextCursor
      : null;

    res.json({
      items: items.map(presentation),
      pagination: {
        nextCursor,
        hasMore,
      },
    });
  }),
);

router.post(
  '/:id/call-token',
  authenticate,
  asyncRoute(async (req, res) => {
    const c = await prisma.consultation.findUnique({
      where: { id: req.params.id },
      include: { astrologer: { select: { id: true } }, user: { select: { id: true } } },
    });
    if (!c) return res.status(404).json({ error: 'Consultation not found' });
    assertConsultationAccess(c, req.principal!);
    if (c.status !== 'ACTIVE') return res.status(400).json({ error: 'Consultation is not active' });
    const result = await callProvider.createCall({
      consultationId: c.id,
      mode: c.mode === 'VIDEO' ? 'VIDEO' : 'AUDIO',
      userId: c.userId,
      astrologerId: c.astrologerId,
    });
    const existing = await prisma.callSession.findFirst({
      where: { consultationId: c.id, endedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (!existing) {
      await prisma.callSession.create({
        data: {
          consultationId: c.id,
          provider: result.provider,
          providerCallId: result.providerCallId,
        },
      });
    }
    res.json(result);
  }),
);

// ACCEPT CONSULTATION
router.post(
  '/:id/accept',
  authenticate,
  requireRole('ASTROLOGER'),
  asyncRoute(async (req, res) => {
    const c = await prisma.consultation.findUnique({
      where: { id: req.params.id },
      include: activeInclude,
    });

    if (!c) {
      return res.status(404).json({
        error: 'Consultation not found',
      });
    }

    if (c.astrologerId !== req.user!.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    if (c.status !== 'RINGING') {
      return res.status(400).json({
        error: 'Consultation is no longer ringing',
      });
    }

    const active = await prisma.consultation.findFirst({
      where: {
        astrologerId: req.user!.id,
        status: 'ACTIVE',
      },
    });

    if (active) {
      return res.status(409).json({
        error: 'Another consultation is already active',
      });
    }

    const now = new Date();

    const updated = await prisma.consultation.update({
      where: { id: c.id },
      data: {
        status: 'ACTIVE',
        acceptedAt: now,
        startedAt: now,
      },
      include: activeInclude,
    });

    emitToConsultation(
      c.id,
      'consultation.connected',
      presentation(updated),
    );

    emitToPrincipal(
      'USER',
      c.userId,
      'consultation.accepted',
      presentation(updated),
    );

    emitToRole('ASTROLOGER', 'consultation.queue.updated', {
      consultationId: c.id,
    });

    await createNotification({
      principalId: c.userId,
      role: 'USER',
      type: 'CONSULTATION_ACCEPTED',
      title: 'Astrologer accepted',
      body: `${c.astrologer.name} is ready to connect`,
      data: { consultationId: c.id },
    });

    res.json(presentation(updated));
  }),
);

// REJECT CONSULTATION
router.post(
  '/:id/reject',
  authenticate,
  requireRole('ASTROLOGER'),
  asyncRoute(async (req, res) => {
    const c = await prisma.consultation.findUnique({
      where: { id: req.params.id },
    });

    if (!c) {
      return res.status(404).json({
        error: 'Consultation not found',
      });
    }

    if (c.astrologerId !== req.user!.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    if (c.status !== 'RINGING') {
      return res.status(400).json({
        error: 'Consultation is no longer ringing',
      });
    }

    const updated = await prisma.consultation.update({
      where: { id: c.id },
      data: {
        status: 'REJECTED',
        rejectedAt: new Date(),
        cancelReason: String(
          req.body?.reason || 'Declined by astrologer',
        ),
      },
    });

    emitToPrincipal(
      'USER',
      c.userId,
      'consultation.rejected',
      updated,
    );

    emitToRole('ASTROLOGER', 'consultation.queue.updated', {
      consultationId: c.id,
    });

    res.json(updated);
  }),
);

// CANCEL CONSULTATION
router.patch(
  '/:id/cancel',
  authenticate,
  asyncRoute(async (req, res) => {
    const c = await prisma.consultation.findUnique({
      where: { id: req.params.id },
    });

    if (!c) {
      return res.status(404).json({
        error: 'Consultation not found',
      });
    }

    assertConsultationAccess(c, req.principal!);

    if (!['RINGING', 'ACTIVE'].includes(c.status)) {
      return res.status(400).json({
        error: 'Consultation cannot be cancelled',
      });
    }

    const updated = await prisma.consultation.update({
      where: { id: c.id },
      data: {
        status: 'CANCELLED',
        cancelReason: String(req.body?.reason || 'Cancelled'),
        endedAt:
          c.status === 'ACTIVE' ? new Date() : undefined,
      },
    });

    emitToConsultation(c.id, 'consultation.ended', updated);

    emitToRole('ASTROLOGER', 'consultation.queue.updated', {
      consultationId: c.id,
    });

    res.json(updated);
  }),
);

// GET CHAT MESSAGES
router.get(
  '/:id/messages',
  authenticate,
  asyncRoute(async (req, res) => {
    const c = await prisma.consultation.findUnique({
      where: { id: req.params.id },
    });

    if (!c) {
      return res.status(404).json({
        error: 'Consultation not found',
      });
    }

    assertConsultationAccess(c, req.principal!);

    const { limit } = parsePagination(req.query, 50, 200);

    const before =
      typeof req.query.before === 'string'
        ? new Date(req.query.before)
        : undefined;

    const items = await prisma.chatMessage.findMany({
      where: {
        consultationId: c.id,
        ...(before && !Number.isNaN(before.getTime())
          ? { createdAt: { lt: before } }
          : {}),
      },
      orderBy: { createdAt: 'asc' },
      take: limit,
    });

    res.json({ items });
  }),
);

// SEND CHAT MESSAGE
router.post(
  '/:id/messages',
  authenticate,
  asyncRoute(async (req, res) => {
    const input = parseBody(messageSchema, req.body);

    const c = await prisma.consultation.findUnique({
      where: { id: req.params.id },
    });

    if (!c) {
      return res.status(404).json({
        error: 'Consultation not found',
      });
    }

    assertConsultationAccess(c, req.principal!);

    if (c.status !== 'ACTIVE') {
      return res.status(400).json({
        error: 'Chat is available only during an active consultation',
      });
    }

    const message = await prisma.chatMessage.create({
      data: {
        consultationId: c.id,
        senderId: req.user!.id,
        senderRole: req.user!.role as Role,
        body: input.body,
        type: input.type,
      },
    });

    emitToConsultation(c.id, 'message.created', message);

    res.status(201).json(message);
  }),
);

// GET KUNDALI
router.get(
  '/:id/kundali',
  authenticate,
  asyncRoute(async (req, res) => {
    const c = await prisma.consultation.findUnique({
      where: { id: req.params.id },
      include: {
        user: {
          select: {
            kundaliJson: true,
            shaniDetails: true,
            dob: true,
            birthTime: true,
            birthPlace: true,
            name: true,
          },
        },
      },
    });

    if (!c) {
      return res.status(404).json({
        error: 'Consultation not found',
      });
    }

    assertConsultationAccess(c, req.principal!);

    if (
      c.status !== 'ACTIVE' &&
      req.user!.role !== 'USER'
    ) {
      return res.status(403).json({
        error: 'Kundali is view-only during an active consultation',
      });
    }

    res.json({
      ...((c.user.kundaliJson as any) || {}),
      shaniDetails: c.user.shaniDetails,
      birth: {
        name: c.user.name,
        dob: c.user.dob,
        birthTime: c.user.birthTime,
        birthPlace: c.user.birthPlace,
      },
    });
  }),
);

// GET CONSULTATION HISTORY
router.get(
  '/:id/history',
  authenticate,
  asyncRoute(async (req, res) => {
    const c = await prisma.consultation.findUnique({
      where: { id: req.params.id },
    });

    if (!c) {
      return res.status(404).json({
        error: 'Consultation not found',
      });
    }

    assertConsultationAccess(c, req.principal!);

    if (
      c.status !== 'ACTIVE' &&
      req.user!.role !== 'USER'
    ) {
      return res.status(403).json({
        error: 'History is view-only during an active consultation',
      });
    }

    const items = await prisma.consultation.findMany({
      where: {
        userId: c.userId,
        status: 'COMPLETED',
        id: { not: c.id },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        aiSummary: true,
        category: true,
        isSolved: true,
        astrologerNotes: true,
        rating: true,
        review: true,
        createdAt: true,
        endedAt: true,
        mode: true,
        astrologer: {
          select: { name: true },
        },
      },
    });

    res.json({ items });
  }),
);

// SAVE ASTROLOGER NOTES
router.post(
  '/:id/notes',
  authenticate,
  requireRole('ASTROLOGER'),
  asyncRoute(async (req, res) => {
    const input = parseBody(noteSchema, req.body);

    const c = await prisma.consultation.findUnique({
      where: { id: req.params.id },
    });

    if (!c) {
      return res.status(404).json({
        error: 'Consultation not found',
      });
    }

    if (c.astrologerId !== req.user!.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const note = await prisma.consultationEvent.create({
      data: {
        consultationId: c.id,
        type: 'REMEDY_NOTE',
        payload: {
          remedyType: input.remedyType,
          body: input.body,
        } as Prisma.InputJsonValue,
      },
    });

    await prisma.consultation.update({
      where: { id: c.id },
      data: { astrologerNotes: input.body },
    });

    res.status(201).json(note);
  }),
);

// END CONSULTATION
router.post(
  '/:id/end',
  authenticate,
  asyncRoute(async (req, res) => {
    const c = await prisma.consultation.findUnique({
      where: { id: req.params.id },
    });

    if (!c) {
      return res.status(404).json({
        error: 'Consultation not found',
      });
    }

    assertConsultationAccess(c, req.principal!);

    const reason =
      req.user!.role === 'ASTROLOGER'
        ? 'ASTROLOGER_ENDED'
        : 'USER_ENDED';

    res.json(await settleConsultation(c.id, reason));
  }),
);

// RATE CONSULTATION
router.post(
  '/:id/rate',
  authenticate,
  requireRole('USER'),
  asyncRoute(async (req, res) => {
    const input = parseBody(rateSchema, req.body);

    const c = await prisma.consultation.findUnique({
      where: { id: req.params.id },
    });

    if (!c) {
      return res.status(404).json({
        error: 'Consultation not found',
      });
    }

    if (c.userId !== req.user!.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const updated = await prisma.consultation.update({
      where: { id: c.id },
      data: {
        rating: input.rating,
        review: input.review,
        ...(input.tags?.length
          ? { category: input.tags.join(',') }
          : {}),
      },
    });

    const agg = await prisma.consultation.aggregate({
      where: {
        astrologerId: c.astrologerId,
        rating: { not: null },
      },
      _avg: { rating: true },
    });

    await prisma.astrologer.update({
      where: { id: c.astrologerId },
      data: {
        rating: +(agg._avg.rating || 5).toFixed(1),
      },
    });

    res.json(presentation(updated));
  }),
);

// SAVE CONSULTATION SUMMARY
router.post(
  '/:id/summary',
  authenticate,
  requireRole('ASTROLOGER'),
  asyncRoute(async (req, res) => {
    const input = parseBody(summarySchema, req.body);

    const c = await prisma.consultation.findUnique({
      where: { id: req.params.id },
    });

    if (!c) {
      return res.status(404).json({
        error: 'Consultation not found',
      });
    }

    if (c.astrologerId !== req.user!.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const updated = await prisma.consultation.update({
      where: { id: c.id },
      data: {
        aiSummary: input.aiSummary,
        category: input.category,
        isSolved: !!input.isSolved,
        astrologerNotes: input.astrologerNotes,
      },
    });

    res.json(presentation(updated));
  }),
);

// GENERATE CONSULTATION SUMMARY
router.post(
  '/:id/summary/generate',
  authenticate,
  requireRole('ASTROLOGER'),
  asyncRoute(async (req, res) => {
    const input = parseBody(generateSummarySchema, req.body);
    const c = await prisma.consultation.findUnique({
      where: { id: req.params.id },
    });
    if (!c) return res.status(404).json({ error: 'Consultation not found' });
    if (c.astrologerId !== req.user!.id) return res.status(403).json({ error: 'Forbidden' });

    let text = input.text?.trim();
    if (!text) {
      const messages = await prisma.chatMessage.findMany({
        where: { consultationId: c.id },
        orderBy: { createdAt: 'asc' },
        select: { senderRole: true, body: true },
      });
      text = messages.map((message) => `${message.senderRole}: ${message.body}`).join('\n');
    }
    if (!text) return res.status(400).json({ error: 'No consultation text is available for summary generation' });

    const result = await aiProvider.summarize({ text, purpose: 'consultation-summary' });
    const updated = await prisma.consultation.update({
      where: { id: c.id },
      data: {
        aiSummary: result.summary,
        category: input.category,
      },
    });
    res.json({
      summary: result.summary,
      providerReference: result.providerReference,
      consultation: presentation(updated),
    });
  }),
);

// GET CONSULTATION BY ID
router.get(
  '/:id',
  authenticate,
  asyncRoute(async (req, res) => {
    const c = await prisma.consultation.findUnique({
      where: { id: req.params.id },
      include: {
        user: {
          select: {
            name: true,
            dob: true,
            birthTime: true,
            birthPlace: true,
            kundaliJson: true,
            shaniDetails: true,
          },
        },
        astrologer: {
          select: {
            name: true,
            level: true,
          },
        },
      },
    });

    if (!c) {
      return res.status(404).json({
        error: 'Not found',
      });
    }

    assertConsultationAccess(c, req.principal!);

    if (c.status !== 'ACTIVE') {
      return res.json({
        ...presentation(c),
        user: { name: c.user.name },
        kundaliHidden: true,
        summaryHidden: true,
      });
    }

    res.json(presentation(c));
  }),
);

export default router;
