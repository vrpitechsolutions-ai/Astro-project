import { NotificationType, Prisma, Role } from '@prisma/client';
import { prisma } from '../config/database.config';
import { cursorWhere, paginated, parsePagination } from '../lib/http';
import { emitToPrincipal } from '../sockets/realtime';

export interface CreateNotificationInput {
  principalId: string;
  role: Role;
  type: NotificationType;
  title: string;
  body: string;
  data?: Prisma.InputJsonValue;
}

export async function createNotification(input: CreateNotificationInput) {
  const notification = await prisma.notification.create({
    data: {
      principalId: input.principalId,
      role: input.role,
      type: input.type,
      title: input.title,
      body: input.body,
      data: input.data,
    },
  });
  emitToPrincipal(input.role, input.principalId, 'notification.created', notification);
  return notification;
}

export async function listNotifications(principalId: string, role: Role, query: Record<string, unknown>) {
  const { limit, cursor } = parsePagination(query);
  const [items, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { principalId, role, ...(cursorWhere(cursor) || {}) },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit,
    }),
    prisma.notification.count({ where: { principalId, role, read: false } }),
  ]);
  return { ...paginated(items, limit), unreadCount };
}
