import express, { type NextFunction, type Request, type Response } from "express";
import type { PrismaClient } from "@prisma/client";
import { AuthError, createAuthService } from "./auth.service";

const DAY = 24 * 60 * 60 * 1000;
const IST = 5.5 * 60 * 60 * 1000;
const RATING_DROP = 0.3;

const readToken = (req: Request) =>
  req.headers.cookie?.split("; ").find((c) => c.startsWith("admin_session="))?.slice("admin_session=".length);

const istDate = (d: Date) => new Date(d.getTime() + IST).toISOString().slice(0, 10);
const round = (n: number) => Math.round(n * 100) / 100;
const shortName = (name: string | null) => {
  if (!name) return "User";
  const [first, ...rest] = name.trim().split(/\s+/);
  return rest.length ? `${first} ${rest[rest.length - 1][0]}.` : first;
};

export function createDashboardRouter(db: PrismaClient) {
  const router = express.Router();
  const auth = createAuthService(db);

  // Only logged-in admins get through
  const requireAdmin = async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.locals.admin = await auth.authenticate(readToken(req));
      next();
    } catch (err) { next(err); }
  };

  async function liveCalls() {
    const rows = await db.consultation.findMany({
      where: { status: "ACTIVE" },
      orderBy: { startedAt: "desc" },
      take: 20,
      include: {
        user: { select: { name: true, isSpecialVideo: true } },
        astrologer: { select: { name: true } },
      },
    });
    return rows.map((c) => ({
      id: c.id,
      user: shortName(c.user.name),
      astrologer: c.astrologer.name,
      mode: c.mode,
      isSpecial: c.mode === "VIDEO" && c.user.isSpecialVideo,
      startedAt: c.startedAt,
      elapsedSeconds: c.startedAt ? Math.floor((Date.now() - c.startedAt.getTime()) / 1000) : 0,
    }));
  }

  async function revenue7Days() {
    const todayStart = Math.floor((Date.now() + IST) / DAY) * DAY - IST;
    const since = new Date(todayStart - 6 * DAY);
    const rows = await db.consultation.findMany({
      where: { status: "COMPLETED", endedAt: { gte: since } },
      select: { endedAt: true, baseCharge: true },
    });
    const days = Array.from({ length: 7 }, (_, i) => ({
      date: istDate(new Date(since.getTime() + i * DAY)),
      amount: 0,
    }));
    for (const r of rows) {
      const day = days.find((d) => d.date === istDate(r.endedAt!));
      if (day) day.amount = round(day.amount + Number(r.baseCharge));
    }
    return { total: round(days.reduce((s, d) => s + d.amount, 0)), today: days[6].amount, days };
  }

  async function ratingDrops() {
    const now = Date.now();
    const average = (from: number, to: number) =>
      db.consultation.groupBy({
        by: ["astrologerId"],
        where: { rating: { not: null }, createdAt: { gte: new Date(from), lt: new Date(to) } },
        _avg: { rating: true },
      });
    const [recent, before] = await Promise.all([
      average(now - 7 * DAY, now),
      average(now - 37 * DAY, now - 7 * DAY),
    ]);
    const old = new Map(before.map((b) => [b.astrologerId, b._avg.rating!]));
    return recent
      .filter((r) => old.has(r.astrologerId) && old.get(r.astrologerId)! - r._avg.rating! >= RATING_DROP)
      .map((r) => ({
        astrologerId: r.astrologerId,
        previous: round(old.get(r.astrologerId)!),
        current: round(r._avg.rating!),
      }));
  }

  async function topRated() {
    return db.astrologer.findMany({
      where: { status: "ACTIVE" },
      orderBy: [{ rating: "desc" }, { totalCalls: "desc" }],
      take: 4,
      select: { id: true, name: true, rating: true },
    });
  }

  async function mostAnalysed() {
    const groups = await db.consultation.groupBy({
      by: ["astrologerId"],
      where: { aiSummary: { not: null } },
      _count: { astrologerId: true },
      orderBy: { _count: { astrologerId: "desc" } },
      take: 4,
    });
    const people = await db.astrologer.findMany({
      where: { id: { in: groups.map((g) => g.astrologerId) } },
      select: { id: true, name: true, rating: true },
    });
    return groups.map((g) => ({
      ...people.find((p) => p.id === g.astrologerId),
      analysedCount: g._count.astrologerId,
    }));
  }

  router.get("/api/admin/dashboard", requireAdmin, async (req, res, next) => {
    try {
      const [activeUsers, liveCount, calls, revenue, drops, top, analysed] = await Promise.all([
        db.user.count({
          where: { consultations: { some: { createdAt: { gte: new Date(Date.now() - 30 * DAY) } } } },
        }),
        db.consultation.count({ where: { status: "ACTIVE" } }),
        liveCalls(),
        revenue7Days(),
        ratingDrops(),
        topRated(),
        mostAnalysed(),
      ]);

      const admin: any = res.locals.admin;
      await (db as any).auditLog?.create({
        data: {
          action: "VIEW_DASHBOARD",
          actorId: admin?.id,
          actorRole: "ADMIN",
          metadata: { email: admin?.email, ip: req.ip, userAgent: req.get("user-agent") },
        },
      });

      res.json({
        stats: { activeUsers, liveCalls: liveCount, revenueToday: revenue.today },
        alerts: { ratingDropCount: drops.length, astrologers: drops },
        revenue,
        topRated: top,
        mostAnalysed: analysed,
        liveCalls: calls,
      });
    } catch (err) { next(err); }
  });

  // Lighter endpoint for refreshing the live list every few seconds
  router.get("/api/admin/dashboard/live", requireAdmin, async (_req, res, next) => {
    try {
      const calls = await liveCalls();
      res.json({ count: await db.consultation.count({ where: { status: "ACTIVE" } }), calls });
    } catch (err) { next(err); }
  });

  router.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
        if (!(err instanceof AuthError)) return next(err);
    res.status(err.status).json({ code: err.code, message: err.message });
  });

  return router;
}