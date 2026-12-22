import { NextFunction, Request, Response } from 'express';
import { Role } from '@prisma/client';
import { HttpError, asyncRoute } from '../lib/http';
import { assertPrincipalActive, Principal, loadPrincipal } from '../services/principal.service';
import { verifyAccessToken } from '../services/auth.service';

export interface AuthPayload {
  id: string;
  role: Role;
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
  if (!header?.startsWith('Bearer ')) throw new HttpError(401, 'Missing or invalid authorization token');
  let claims;
  try {
    claims = verifyAccessToken(header.slice(7));
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }
  const context = await loadPrincipal(claims.id, claims.role);
  if (!context) throw new HttpError(401, 'Account not found');
  assertPrincipalActive(context.principal);
  req.user = { id: claims.id, role: claims.role };
  req.principal = context.principal;
  next();
});

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) throw new HttpError(403, 'Forbidden: insufficient permissions');
    next();
  };
}
