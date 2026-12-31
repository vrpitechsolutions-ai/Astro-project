import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '../config/database.config';

const router = Router();

const requestInfoSchema = z.object({
  message: z.string().min(3, 'Please provide details about the requested information'),
  missingFields: z.array(z.string()).optional(),
});

const resolveAlertSchema = z.object({
  note: z.string().optional(),
});

// 1. POST /api/admin/users/:id/request-info
router.post('/users/:id/request-info', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = requestInfoSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten().fieldErrors });
    }
    const { id } = req.params;
    const { message, missingFields } = parsed.data;
    const adminId = (req as any).user?.id;

    const astros = await prisma.$queryRaw<Array<{ id: string; name: string }>>`SELECT "id", "name" FROM "Astrologer" WHERE "id"::text = ${id} LIMIT 1`;
    if (astros.length > 0) {
      try { await prisma.$executeRaw`UPDATE "Astrologer" SET "verificationNote" = ${message}, "updatedAt" = NOW() WHERE "id"::text = ${id}`; } catch {}
      if (adminId) {
        try {
          await prisma.$executeRaw`INSERT INTO "AdminAuditLog" ("id", "adminId", "action", "targetType", "targetId", "metadata", "createdAt") VALUES (${crypto.randomUUID()}, ${adminId}, 'REQUEST_MORE_INFO', 'Astrologer', ${id}, ${JSON.stringify({ message, missingFields: missingFields ?? [] })}::jsonb, NOW())`;
        } catch {}
      }
      return res.status(200).json({
        message: 'Information request sent to applicant',
        applicantId: astros[0].id,
        name: astros[0].name,
        verificationNote: message,
        missingFields: missingFields ?? [],
      });
    }

    const users = await prisma.$queryRaw<Array<{ id: string; name: string | null }>>`SELECT "id", "name" FROM "User" WHERE "id"::text = ${id} LIMIT 1`;
    if (users.length === 0) return res.status(404).json({ error: 'Applicant or user not found' });

    if (adminId) {
      try { await prisma.$executeRaw`INSERT INTO "AdminAuditLog" ("id", "adminId", "action", "targetType", "targetId", "metadata", "createdAt") VALUES (${crypto.randomUUID()}, ${adminId}, 'REQUEST_MORE_INFO', 'Astrologer', ${id}, ${JSON.stringify({ message, missingFields: missingFields ?? [] })}::jsonb, NOW())`; } catch {}
    }
    return res.status(200).json({
      message: 'Information request sent to user',
      userId: users[0].id,
      name: users[0].name,
      requestMessage: message,
      missingFields: missingFields ?? [],
    });
  } catch (err) {
    next(err);
  }
});

// 2. GET /api/admin/astrologers/alerts
router.get('/astrologers/alerts', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const astrologers = await prisma.$queryRaw<Array<Record<string, any>>>`SELECT * FROM "Astrologer" ORDER BY "updatedAt" DESC`;
    let resolvedIds = new Set<string>();
    try {
      const resolvedLogs = await prisma.$queryRaw<Array<{ targetId: string }>>`SELECT "targetId" FROM "AdminAuditLog" WHERE "action" = 'RESOLVE_ASTROLOGER_ALERT'`;
      resolvedIds = new Set(resolvedLogs.map((l) => l.targetId));
    } catch {}

    const alerts: Array<Record<string, unknown>> = [];
    const dismissedAlerts: Array<Record<string, unknown>> = [];
    for (const a of astrologers) {
      const rating = Number(a.rating ?? 5);
      if (rating < 4.0 && !resolvedIds.has(`low-rating-${a.id}`)) {
        alerts.push({
          id: `low-rating-${a.id}`,
          astrologerId: a.id,
          astrologerName: a.name,
          mobile: a.mobile,
          level: a.level,
          type: 'LOW_RATING',
          severity: rating < 3.0 ? 'HIGH' : 'MEDIUM',
          message: `Rating dropped to ${rating.toFixed(1)} across ${a.totalCalls ?? 0} calls`,
          status: 'OPEN',
          createdAt: a.updatedAt,
        });
      }
      if (a.status === 'PENDING') {
        const alertObj = {
          id: `pending-kyc-${a.id}`,
          astrologerId: a.id,
          astrologerName: a.name,
          mobile: a.mobile,
          level: a.level,
          type: 'PENDING_VERIFICATION',
          severity: 'LOW',
          message: 'Onboarding verification pending review',
          status: resolvedIds.has(`pending-kyc-${a.id}`) ? 'RESOLVED' : 'OPEN',
          createdAt: a.createdAt,
        };
        if (alertObj.status === 'RESOLVED') {
          dismissedAlerts.push(alertObj);
        } else {
          alerts.push(alertObj);
        }
      }
    }

    return res.status(200).json({ total: alerts.length, items: alerts, dismissedItems: dismissedAlerts });
  } catch (err) {
    next(err);
  }
});

// 3. PATCH /api/admin/astrologers/alerts/:id/resolve
router.patch('/astrologers/alerts/:id/resolve', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = resolveAlertSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten().fieldErrors });
    }
    const alertId = req.params.id;
    const adminId = (req as any).user?.id;

    if (adminId) {
      try {
        await prisma.$executeRaw`INSERT INTO "AdminAuditLog" ("id", "adminId", "action", "targetType", "targetId", "metadata", "createdAt") VALUES (${crypto.randomUUID()}, ${adminId}, 'RESOLVE_ALERT', 'Alert', ${alertId}, ${JSON.stringify({ note: parsed.data.note ?? 'Resolved by admin' })}::jsonb, NOW())`;
      } catch {}
    }

    return res.status(200).json({
      id: alertId,
      status: 'RESOLVED',
      note: parsed.data.note ?? 'Resolved by admin',
      resolvedAt: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

// 4. GET /api/admin/ranking
router.get('/ranking', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const levelFilter = typeof req.query.level === 'string' ? req.query.level.toUpperCase() : undefined;
    const astrologers = await prisma.$queryRaw<Array<Record<string, any>>>`SELECT * FROM "Astrologer"`;

    const filtered = astrologers
      .filter((a) => !levelFilter || !['ASSOCIATE', 'SENIOR', 'EXPERT'].includes(levelFilter) || a.level === levelFilter)
      .sort((a, b) => Number(b.priorityScore ?? 0) - Number(a.priorityScore ?? 0) || Number(b.rating ?? 0) - Number(a.rating ?? 0));

    const ranked = filtered.map((a, index) => ({ rank: index + 1, ...a }));
    return res.status(200).json(JSON.parse(JSON.stringify({ total: ranked.length, items: ranked }, (_k, v) => typeof v === "bigint" ? Number(v) : v)));
  } catch (err) {
    next(err);
  }
});

export default router;

// 5. POST /api/auth/admin/signup handler
const adminSignupSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export async function adminSignupHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = adminSignupSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten().fieldErrors });
    }
    const email = parsed.data.email.trim().toLowerCase();
    const existing = await prisma.$queryRaw<Array<{ id: string }>>`SELECT id FROM "Admin" WHERE email = ${email} LIMIT 1`;
    if (existing.length > 0) return res.status(409).json({ error: 'An admin account with this email already exists' });

    const id = crypto.randomUUID();
    const passwordHash = crypto.createHash('sha256').update(parsed.data.password).digest('hex');
    const name = parsed.data.name.trim();
    await prisma.$executeRaw`INSERT INTO "Admin" ("id", "email", "passwordHash", "name", "twoFactorEnabled", "createdAt") VALUES (${id}, ${email}, ${passwordHash}, ${name}, false, NOW())`;

    return res.status(201).json({
      message: 'Admin account created successfully',
      role: 'ADMIN',
      admin: { id, name, email, createdAt: new Date().toISOString() },
    });
  } catch (err) {
    next(err);
  }
}



