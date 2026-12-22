import { AstrologerLevel, Level } from '@prisma/client';
import { prisma } from '../config/database.config';

export type LevelDefaults = Pick<
  Level,
  'code' | 'name' | 'rank' | 'payoutPerMin' | 'minCalls' | 'minRating'
>;

export type LevelUpdate = Partial<Pick<Level, 'payoutPerMin' | 'minCalls' | 'minRating'>>;

export const adminLevelsRepository = {
  upsertDefault: (level: LevelDefaults) =>
    prisma.level.upsert({
      where: { code: level.code },
      update: {},
      create: level,
    }),

  getAll: (includeInactive = false) =>
    prisma.level.findMany({
      where: includeInactive ? undefined : { isActive: true },
      orderBy: { rank: 'asc' },
    }),

  update: (code: AstrologerLevel, data: LevelUpdate) =>
    prisma.level.update({ where: { code }, data }),

  countPendingPromotions: () =>
    prisma.astrologer.count({ where: { status: 'ACTIVE', pendingLevel: { not: null } } }),
};
