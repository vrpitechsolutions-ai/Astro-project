import { NextFunction, Request, Response } from 'express';
import { Role } from '@prisma/client';
import { HttpError, asyncRoute } from '../lib/http';
import { assertPrincipalActive, Principal, loadPrincipal } from '../services/principal.service';
import { verifyAccessToken } from '../services/auth.service';
import { prisma } from '../config/database.config';
import { AuthError, createAuthService } from '../auth.service';

export interface AuthPayload {
  id: string;
  role: Role;
}

const cookieAuth = createAuthService(prisma);

function readAdminSessionCookie(req: Request) {
  for (const part of (req.headers.cookie || '').split(';')) {
    const [name, ...valueParts] = part.trim().split('=');
    if (name === 'admin_session') {
      try {
        return decodeURIComponent(valueParts.join('='));
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
      principal?: Principal;
    }
  }
}

export const authenticate = asyncRoute(async (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    try {
      const claims = verifyAccessToken(header.slice(7));
      const context = await loadPrincipal(claims.id, claims.role);
      if (!context) throw new HttpError(401, 'Account not found');
      assertPrincipalActive(context.principal);
      req.user = { id: claims.id, role: claims.role };
      req.principal = context.principal;
      return next();
    } catch {}
  }

  const sessionToken = readAdminSessionCookie(req);
  if (!sessionToken) throw new HttpError(401, 'Missing or invalid authorization token');

  try {
    const admin = await cookieAuth.authenticate(sessionToken);
    const context = await loadPrincipal(admin.id, 'ADMIN');
    if (!context) throw new HttpError(401, 'Account not found');
    assertPrincipalActive(context.principal);
    req.user = { id: admin.id, role: 'ADMIN' };
    req.principal = context.principal;
    next();
  } catch (error) {
    if (error instanceof AuthError) {
      throw new HttpError(error.status, error.message);
    }
    throw error;
  }
});

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) throw new HttpError(403, 'Forbidden: insufficient permissions');
    next();
  };
}
