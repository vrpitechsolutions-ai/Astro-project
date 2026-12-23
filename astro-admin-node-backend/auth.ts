import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'astroconnect_jwt_super_secret_2026';

export type UserRole = 'USER' | 'ASTROLOGER' | 'ADMIN';

export interface AuthPayload {
  id: number;
  role: UserRole;
  email?: string;
}

export interface AuthRequest extends Request {
  user?: AuthPayload;
}

const activeShortTokens = new Map<string, AuthPayload>();

export function generateToken(payload: AuthPayload): string {
  const shortToken = crypto.randomBytes(6).toString('base64url');
  activeShortTokens.set(shortToken, payload);
  return shortToken;
}

export function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Unauthorized: Missing Bearer token' });
  }
  const token = authHeader.split(' ')[1];

  const sessionUser = activeShortTokens.get(token);
  if (sessionUser) {
    req.user = sessionUser;
    return next();
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET) as AuthPayload;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Unauthorized: Invalid or expired token' });
  }
}

export function authorizeRoles(...allowedRoles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Access restricted to [${allowedRoles.join(', ')}]`,
      });
    }
    next();
  };
}
