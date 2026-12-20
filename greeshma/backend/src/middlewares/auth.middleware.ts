import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { envConfig } from '../config/env.config';

export interface AuthPayload { id: string; role: 'USER' | 'ASTROLOGER' | 'ADMIN'; }
declare global { namespace Express { interface Request { user?: AuthPayload; } } }

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ error: 'Missing or invalid authorization token' });
  try {
    req.user = jwt.verify(header.slice(7), envConfig.jwtSecret) as AuthPayload;
    return next();
  } catch { return res.status(401).json({ error: 'Invalid or expired token' }); }
}

export function requireRole(...roles: Array<AuthPayload['role']>) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
    return next();
  };
}
