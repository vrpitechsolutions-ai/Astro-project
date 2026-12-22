
import { Prisma } from '@prisma/client';
import { prisma } from '../config/database.config';

interface AdminAuditInput {
  actorId: string;
  action: string;
  targetType: string;
  targetId?: string;
  metadata?: Prisma.InputJsonValue;
}

export async function createAdminAuditLog(
  input: AdminAuditInput,
  db: Prisma.TransactionClient = prisma
) {
  return db.auditLog.create({
    data: {
      actorId: input.actorId,
      actorRole: 'ADMIN',
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      metadata: input.metadata
    }
  });
}
