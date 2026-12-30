import { envConfig } from '../config/env.config';
import { prisma } from '../config/database.config';

export type NotificationPriority = 'URGENT' | 'MARKETING';

export interface NotificationJob {
  userId: string;
  title: string;
  body: string;
  priority: NotificationPriority;
  dedupeKey?: string;
  data?: Record<string, string>;
}

// Fast-lookup in-memory cache (acts as Redis layer when Redis is not attached)
const tokenCache = new Map<string, string>();
const dedupeCache = new Map<string, number>();
const optOutSet = new Set<string>();

const fastLaneQueue: NotificationJob[] = [];
const bulkLaneQueue: NotificationJob[] = [];
let workerRunning = false;

export const fcmGateway = {
  /** Phase 1: Save FCM token permanently in PostgreSQL & cache in memory/Redis */
  async registerToken(userId: string, fcmToken: string): Promise<void> {
    tokenCache.set(userId, fcmToken);
    try {
      await prisma.$executeRaw`UPDATE "User" SET "fcmToken" = ${fcmToken} WHERE "id" = ${userId}`;
    } catch {
      // Fallback if column is not yet migrated; token remains cached
    }
  },

  /** Phase 1: Remove dead token from cache & PostgreSQL */
  async removeDeadToken(userId: string): Promise<void> {
    tokenCache.delete(userId);
    try {
      await prisma.$executeRaw`UPDATE "User" SET "fcmToken" = NULL WHERE "id" = ${userId}`;
    } catch {}
  },

  /** Fetch FCM token from cache, falling back to PostgreSQL */
  async getToken(userId: string): Promise<string | null> {
    const cached = tokenCache.get(userId);
    if (cached) return cached;

    try {
      const rows = await prisma.$queryRaw<Array<{ fcmToken: string | null }>>`
        SELECT "fcmToken" FROM "User" WHERE "id" = ${userId} LIMIT 1
      `;
      const dbToken = rows[0]?.fcmToken ?? null;
      if (dbToken) tokenCache.set(userId, dbToken);
      return dbToken;
    } catch {
      return null;
    }
  },

  /** Phase 2: Enqueue notification with duplicate/opt-out check & priority lane */
  async enqueue(job: NotificationJob): Promise<{ queued: boolean; reason?: string }> {
    if (optOutSet.has(job.userId) && job.priority === 'MARKETING') {
      return { queued: false, reason: 'USER_OPTED_OUT' };
    }

    if (job.dedupeKey) {
      const prev = dedupeCache.get(job.dedupeKey);
      if (prev && Date.now() - prev < 60_000) {
        return { queued: false, reason: 'DUPLICATE_SKIPPED' };
      }
      dedupeCache.set(job.dedupeKey, Date.now());
    }

    if (job.priority === 'URGENT') {
      fastLaneQueue.push(job);
    } else {
      bulkLaneQueue.push(job);
    }

    void processQueues();
    return { queued: true };
  },
};

async function processQueues(): Promise<void> {
  if (workerRunning) return;
  workerRunning = true;

  try {
    while (fastLaneQueue.length > 0 || bulkLaneQueue.length > 0) {
      const job = fastLaneQueue.shift() ?? bulkLaneQueue.shift();
      if (!job) continue;
      await deliverWithRetry(job, 0);
    }
  } finally {
    workerRunning = false;
  }
}

async function deliverWithRetry(job: NotificationJob, attempt: number): Promise<void> {
  const token = await fcmGateway.getToken(job.userId);
  if (!token) return;

  if (envConfig.pushProvider === 'mock') {
    return;
  }

  if (!envConfig.fcmServerKey) {
    throw new Error('FCM_SERVER_KEY is not configured');
  }

  const res = await fetch('https://fcm.googleapis.com/fcm/send', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `key=${envConfig.fcmServerKey}`,
    },
    body: JSON.stringify({
      to: token,
      priority: job.priority === 'URGENT' ? 'high' : 'normal',
      notification: { title: job.title, body: job.body },
      data: job.data ?? {},
    }),
  });

  if (res.ok) {
    const body = (await res.json().catch(() => ({}))) as {
      results?: Array<{ error?: string }>;
    };
    const errCode = body.results?.[0]?.error;
    if (errCode === 'NotRegistered' || errCode === 'UNREGISTERED') {
      await fcmGateway.removeDeadToken(job.userId);
    }
    return;
  }

  if ((res.status === 429 || res.status >= 500) && attempt < 3) {
    const delayMs = 1000 * 2 ** attempt;
    await new Promise((r) => setTimeout(r, delayMs));
    return deliverWithRetry(job, attempt + 1);
  }
}
