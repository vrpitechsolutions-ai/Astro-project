import { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodTypeAny, z } from 'zod';

export class HttpError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

export function asyncRoute(handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

export function parseBody<T extends ZodTypeAny>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) throw new HttpError(400, 'Validation failed', result.error.issues);
  return result.data;
}

export function parseQuery<T extends ZodTypeAny>(schema: T, data: unknown): z.infer<T> {
  return parseBody(schema, data);
}

export function parsePagination(query: Record<string, unknown>, defaultLimit = 20, maxLimit = 100) {
  const rawLimit = Number(query.limit ?? defaultLimit);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), maxLimit) : defaultLimit;
  const cursor = typeof query.cursor === 'string' && query.cursor ? query.cursor : undefined;
  return { limit, cursor };
}

export interface CursorLike {
  id: string;
  createdAt: Date;
}

export function cursorWhere(cursor?: string) {
  if (!cursor) return undefined;
  try {
    const decoded = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')) as { createdAt: string; id: string };
    const createdAt = new Date(decoded.createdAt);
    if (Number.isNaN(createdAt.getTime())) return undefined;
    return {
      OR: [
        { createdAt: { lt: createdAt } },
        { createdAt, id: { lt: decoded.id } },
      ],
    };
  } catch {
    return undefined;
  }
}

export function buildNextCursor(items: CursorLike[], limit: number): string | null {
  if (items.length < limit || items.length === 0) return null;
  const last = items[items.length - 1];
  return Buffer.from(JSON.stringify({ createdAt: last.createdAt.toISOString(), id: last.id })).toString('base64url');
}

export function paginated<T extends CursorLike>(items: T[], limit: number) {
  return { items, nextCursor: buildNextCursor(items, limit) };
}

export function requireEnum<T extends string>(value: unknown, allowed: readonly T[], field: string): T {
  if (typeof value !== 'string' || !allowed.includes(value as T)) throw new HttpError(400, `Invalid ${field}`);
  return value as T;
}
