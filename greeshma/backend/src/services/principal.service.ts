import { Role } from '@prisma/client';
import { prisma } from '../config/database.config';
import { HttpError } from '../lib/http';

export interface Principal {
  id: string;
  role: Role;
  status: string;
  name: string;
  mobile: string;
}

export interface PrincipalContext {
  principal: Principal;
  raw: any;
}

export async function loadPrincipal(id: string, role: Role): Promise<PrincipalContext | null> {
  if (role === 'USER') {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user || user.deletedAt) return null;
    return { raw: user, principal: { id: user.id, role: 'USER', status: user.status, name: user.name || user.mobile, mobile: user.mobile } };
  }
  if (role === 'ASTROLOGER') {
    const astrologer = await prisma.astrologer.findUnique({ where: { id } });
    if (!astrologer) return null;
    return { raw: astrologer, principal: { id: astrologer.id, role: 'ASTROLOGER', status: astrologer.status, name: astrologer.name, mobile: astrologer.mobile } };
  }
  const admin = await prisma.admin.findUnique({ where: { id } });
  if (!admin) return null;
  return { raw: admin, principal: { id: admin.id, role: 'ADMIN', status: 'ACTIVE', name: admin.name, mobile: '' } };
}

export async function requirePrincipal(id: string, role: Role): Promise<PrincipalContext> {
  const context = await loadPrincipal(id, role);
  if (!context) throw new HttpError(401, 'Principal not found');
  assertPrincipalActive(context.principal);
  return context;
}

export function assertPrincipalActive(principal: Principal) {
  if (principal.role === 'USER' && principal.status === 'BLOCKED') {
    throw new HttpError(403, 'User account is blocked');
  }
}

export function assertConsultationAccess(consultation: { userId: string; astrologerId: string }, principal: Principal) {
  if (principal.role === 'ADMIN') return;
  if (principal.role === 'USER' && consultation.userId === principal.id) return;
  if (principal.role === 'ASTROLOGER' && consultation.astrologerId === principal.id) return;
  throw new HttpError(403, 'Forbidden: not a participant of this consultation');
}

export function assertOwnership(ownerId: string, principal: Principal, allowAdmin = true) {
  if (allowAdmin && principal.role === 'ADMIN') return;
  if (ownerId !== principal.id) throw new HttpError(403, 'Forbidden: insufficient permissions');
}
