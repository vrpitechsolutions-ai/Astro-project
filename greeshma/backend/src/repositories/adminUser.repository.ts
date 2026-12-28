
import { LedgerType, Prisma, UserStatus } from '@prisma/client';
import { prisma } from '../config/database.config';
import { HttpError } from '../lib/http';

type UserListPage = { page: number; limit: number };
type WalletCreditInput = {
  userId: string;
  adminId: string;
  amount: number;
  reason: string;
  idempotencyKey: string;
};

function isSameWalletCredit(
  existing: { userId: string; type: LedgerType; totalPaid: number; description: string | null },
  input: WalletCreditInput,
) {
  return existing.userId === input.userId
    && existing.type === 'ADMIN_CREDIT'
    && existing.totalPaid === input.amount
    && existing.description === input.reason;
}

async function getIdempotentCredit(input: WalletCreditInput) {
  const existing = await prisma.walletLedger.findUnique({
    where: { idempotencyKey: input.idempotencyKey },
  });
  if (!existing) return null;
  if (!isSameWalletCredit(existing, input)) {
    throw new HttpError(409, 'Idempotency key was already used for a different request');
  }
  const user = await prisma.user.findUnique({
    where: { id: input.userId },
    select: { id: true, walletBalance: true },
  });
  if (!user) throw new HttpError(404, 'User not found');
  return { user, transaction: existing, replayed: true };
}

export const adminUserRepository = {

  // POST - Check whether user already exists
  getUserByMobile: (mobile: string) =>
    prisma.user.findUnique({
      where: {
        mobile,
      },
      select: {
        id: true,
        mobile: true,
      },
    }),

  // POST - Create a new user
  createUser: (data: {
    name: string;
    mobile: string;
    city?: string;
  }) =>
    prisma.user.create({
      data: {
        name: data.name,
        mobile: data.mobile,
        city: data.city,
        status: UserStatus.ACTIVE,
      },
      select: {
        id: true,
        name: true,
        mobile: true,
        city: true,
        status: true,
        walletBalance: true,
        isSpecialVideo: true,
        createdAt: true,
      },
    }),

  // PUT - Update existing user profile
  updateUser: (
    id: string,
    data: Prisma.UserUpdateInput
  ) =>
    prisma.user.update({
      where: {
        id,
      },
      data,
      select: {
        id: true,
        name: true,
        mobile: true,
        city: true,
        status: true,
        walletBalance: true,
        isSpecialVideo: true,
        createdAt: true,
        updatedAt: true,
      },
    }),

  // GET - Users based on selected filter
  getUsersByFilter: (filter: string) => {

    const where: Prisma.UserWhereInput = {};

    switch (filter) {

      case 'all':
        break;

      case 'new': {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        where.createdAt = {
          gte: sevenDaysAgo,
        };
        break;
      }

      case 'active':
        where.status = UserStatus.ACTIVE;
        break;

      case 'blocked':
        where.status = UserStatus.BLOCKED;
        break;

      case 'special':
        where.isSpecialVideo = true;
        break;

      case 'low-balance':
        where.walletBalance = {
          lte: 100,
        };
        where.status = UserStatus.ACTIVE;
        break;

      default:
        throw new Error('Invalid user filter');
    }

    return prisma.user.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        name: true,
        mobile: true,
        city: true,
        status: true,
        walletBalance: true,
        isNewUserOffer: true,
        isSpecialVideo: true,
        createdAt: true,
        _count: {
          select: {
            consultations: true,
          },
        },
      },
    });
  },

  // GET - Low balance users
  getLowBalanceUsers: () =>
    prisma.user.findMany({
      where: {
        walletBalance: {
          lte: 100,
        },
        status: UserStatus.ACTIVE,
      },
      orderBy: {
        walletBalance: 'asc',
      },
    }),

  // GET - All users with search and optional filters
  getAllUsers: (search?: string, filter?: string) => {

    const where: Prisma.UserWhereInput = {};

    if (search) {
      where.OR = [
        {
          name: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          mobile: {
            contains: search,
          },
        },
        {
          city: {
            contains: search,
            mode: 'insensitive',
          },
        },
      ];
    }

    if (filter?.toUpperCase() === 'NEW') {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      where.createdAt = {
        gte: sevenDaysAgo,
      };
    }

    if (filter?.toUpperCase() === 'ACTIVE') {
      where.status = UserStatus.ACTIVE;
    }

    if (filter?.toUpperCase() === 'BLOCKED') {
      where.status = UserStatus.BLOCKED;
    }

    if (filter?.toUpperCase() === 'SPECIAL') {
      where.isSpecialVideo = true;
    }

    if (filter?.toUpperCase() === 'LOW_BALANCE') {
      where.walletBalance = {
        lte: 100,
      };
      where.status = UserStatus.ACTIVE;
    }

    return prisma.user.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        name: true,
        mobile: true,
        city: true,
        walletBalance: true,
        status: true,
        isSpecialVideo: true,
        createdAt: true,
        _count: {
          select: {
            consultations: true,
          },
        },
      },
    });
  },

  // GET - Individual user details
  getUserById: (id: string) =>
    prisma.user.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        name: true,
        mobile: true,
        email: true,
        city: true,
        status: true,
        walletBalance: true,
        isSpecialVideo: true,
        language: true,
        createdAt: true,
      },
    }),

  getUserOverview: async (id: string) => {
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        mobile: true,
        email: true,
        city: true,
        status: true,
        walletBalance: true,
        isSpecialVideo: true,
        language: true,
        createdAt: true,
      },
    });
    if (!user) return null;

    const [spend, totalConsultations, completedConsultations, topAstrologerGroups] = await Promise.all([
      prisma.walletLedger.aggregate({
        where: { userId: id, type: 'CONSULTATION_DEBIT', status: 'COMPLETED' },
        _sum: { totalPaid: true },
      }),
      prisma.consultation.count({ where: { userId: id } }),
      prisma.consultation.count({ where: { userId: id, status: 'COMPLETED' } }),
      prisma.consultation.groupBy({
        by: ['astrologerId'],
        where: { userId: id, status: 'COMPLETED' },
        _count: { astrologerId: true },
        orderBy: [{ _count: { astrologerId: 'desc' } }, { astrologerId: 'asc' }],
        take: 1,
      }),
    ]);

    const topAstrologer = topAstrologerGroups.length
      ? await prisma.astrologer.findUnique({
          where: { id: topAstrologerGroups[0].astrologerId },
          select: { id: true, name: true },
        })
      : null;

    return {
      ...user,
      totalSpend: spend._sum.totalPaid ?? 0,
      totalConsultations,
      completedConsultations,
      memberSince: user.createdAt,
      preferredLanguage: user.language,
      topAstrologer,
    };
  },

  getUserConsultations: async (userId: string, page: UserListPage) => {
    const where = { userId };
    const [items, total] = await Promise.all([
      prisma.consultation.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page.page - 1) * page.limit,
        take: page.limit,
        select: {
          id: true,
          mode: true,
          status: true,
          topic: true,
          requestedAt: true,
          startedAt: true,
          endedAt: true,
          durationSeconds: true,
          baseCharge: true,
          gstAmount: true,
          rating: true,
          review: true,
          createdAt: true,
          astrologer: { select: { id: true, name: true, level: true } },
        },
      }),
      prisma.consultation.count({ where }),
    ]);
    return { items, total };
  },

  getUserTransactions: async (userId: string, page: UserListPage) => {
    const where = { userId, type: { not: 'ASTROLOGER_CREDIT' as const } };
    const [items, total] = await Promise.all([
      prisma.walletLedger.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page.page - 1) * page.limit,
        take: page.limit,
        select: {
          id: true,
          type: true,
          direction: true,
          status: true,
          currency: true,
          baseAmount: true,
          gstAmount: true,
          totalPaid: true,
          balanceAfter: true,
          description: true,
          referenceId: true,
          createdAt: true,
        },
      }),
      prisma.walletLedger.count({ where }),
    ]);
    return { items, total };
  },

  getUserSummaries: async (userId: string, page: UserListPage) => {
    const where = { userId, status: 'COMPLETED' as const, aiSummary: { not: null } };
    const [items, total] = await Promise.all([
      prisma.consultation.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page.page - 1) * page.limit,
        take: page.limit,
        select: {
          id: true,
          mode: true,
          category: true,
          aiSummary: true,
          isSolved: true,
          rating: true,
          createdAt: true,
          astrologer: { select: { id: true, name: true } },
        },
      }),
      prisma.consultation.count({ where }),
    ]);
    return { items, total };
  },

  recordSummaryAccess: (data: {
    adminId: string;
    userId: string;
    summaryCount: number;
  }) =>
    prisma.auditLog.create({
      data: {
        actorId: data.adminId,
        actorRole: 'ADMIN',
        action: 'ADMIN_USER_SUMMARIES_VIEWED',
        targetType: 'USER',
        targetId: data.userId,
        metadata: { summaryCount: data.summaryCount },
      },
      select: { createdAt: true, actorId: true },
    }),

  updateVideoAccess: (data: { userId: string; adminId: string; enabled: boolean }) =>
    prisma.$transaction(async (tx) => {
      const current = await tx.user.findUnique({
        where: { id: data.userId },
        select: { isSpecialVideo: true },
      });
      if (!current) throw new HttpError(404, 'User not found');
      const user = await tx.user.update({
        where: { id: data.userId },
        data: { isSpecialVideo: data.enabled },
        select: { id: true, isSpecialVideo: true },
      });
      await tx.auditLog.create({
        data: {
          actorId: data.adminId,
          actorRole: 'ADMIN',
          action: 'ADMIN_USER_VIDEO_ACCESS_UPDATED',
          targetType: 'USER',
          targetId: data.userId,
          metadata: { previous: current.isSpecialVideo, enabled: data.enabled },
        },
      });
      return user;
    }),

  updateUserStatus: (data: { userId: string; adminId: string; status: UserStatus }) =>
    prisma.$transaction(async (tx) => {
      const current = await tx.user.findUnique({
        where: { id: data.userId },
        select: { status: true },
      });
      if (!current) throw new HttpError(404, 'User not found');
      const user = await tx.user.update({
        where: { id: data.userId },
        data: { status: data.status },
        select: { id: true, status: true },
      });
      if (data.status === 'BLOCKED') {
        await tx.refreshSession.updateMany({
          where: { userId: data.userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: data.adminId,
          actorRole: 'ADMIN',
          action: data.status === 'BLOCKED' ? 'ADMIN_USER_BLOCKED' : 'ADMIN_USER_UNBLOCKED',
          targetType: 'USER',
          targetId: data.userId,
          metadata: { previous: current.status, status: data.status },
        },
      });
      return user;
    }),

  addWalletCredit: async (data: WalletCreditInput) => {
    const existing = await getIdempotentCredit(data);
    if (existing) return existing;

    try {
      return await prisma.$transaction(async (tx) => {
        const user = await tx.user.update({
          where: { id: data.userId },
          data: { walletBalance: { increment: data.amount } },
          select: { id: true, walletBalance: true },
        });
        const transaction = await tx.walletLedger.create({
          data: {
            userId: data.userId,
            type: 'ADMIN_CREDIT',
            direction: 'CREDIT',
            status: 'COMPLETED',
            sourceType: 'ADMIN',
            sourceId: data.adminId,
            idempotencyKey: data.idempotencyKey,
            baseAmount: data.amount,
            gstAmount: 0,
            totalPaid: data.amount,
            balanceAfter: user.walletBalance,
            description: data.reason,
            metadata: { adminId: data.adminId, reason: data.reason },
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: data.adminId,
            actorRole: 'ADMIN',
            action: 'ADMIN_USER_WALLET_CREDITED',
            targetType: 'USER',
            targetId: data.userId,
            metadata: {
              amount: data.amount,
              currency: 'INR',
              reason: data.reason,
              transactionId: transaction.id,
            },
          },
        });
        return { user, transaction, replayed: false };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const replay = await getIdempotentCredit(data);
        if (replay) return replay;
        throw new HttpError(409, 'Idempotency key was already used');
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new HttpError(404, 'User not found');
      }
      throw error;
    }
  },

};
