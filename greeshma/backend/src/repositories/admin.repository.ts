import {
  AstrologerLevel,
  AstrologerStatus,
  ConsultationMode,
  DocumentStatus,
  LedgerDirection,
  LedgerType,
  PayoutStatus,
  Prisma,
  RemedyType,
  TicketStatus,
  UserStatus,
} from '@prisma/client';
import { prisma } from '../config/database.config';

import {
  buildNextCursor,
  cursorWhere,
  parsePagination,
} from '../lib/http';

export const adminRepository = {
  createAuditLog: async (data: {
    actorId?: string;
    action: string;
    targetType?: string;
    targetId?: string;
    metadata?: Prisma.InputJsonValue;
  }) => {
    return prisma.auditLog.create({
      data: {
        actorId: data.actorId,
        actorRole: 'ADMIN',
        action: data.action,
        targetType: data.targetType,
        targetId: data.targetId,
        metadata: data.metadata,
      },
    });
  },

  getAuditLogs: async (limit = 50) => {
    return prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  },

  getDashboardStats: async () => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      activeUsers,
      totalAstrologers,
      pendingAstrologers,
      onlineAstrologers,
      liveCalls,
      todayConsultations,
      todayRecharges,
      pendingPayouts,
      openTickets,
    ] = await Promise.all([
      prisma.user.count({ where: { status: 'ACTIVE', deletedAt: null } }),
      prisma.astrologer.count(),
      prisma.astrologer.count({ where: { status: 'PENDING' } }),
      prisma.astrologer.count({ where: { status: 'ACTIVE', isOnline: true } }),
      prisma.consultation.count({ where: { status: { in: ['ACTIVE', 'RINGING'] } } }),
      prisma.consultation.aggregate({
        where: { status: 'COMPLETED', endedAt: { gte: startOfToday } },
        _count: { id: true },
        _sum: { baseCharge: true, gstAmount: true, astrologerEarning: true },
      }),
      prisma.walletLedger.aggregate({
        where: { type: 'RECHARGE', status: 'COMPLETED', createdAt: { gte: startOfToday } },
        _sum: { baseAmount: true, gstAmount: true, totalPaid: true },
      }),
      prisma.payout.aggregate({
        where: { status: 'PENDING' },
        _count: { id: true },
        _sum: { amount: true },
      }),
      prisma.supportTicket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
    ]);

    return {
      activeUsers,
      totalAstrologers,
      pendingAstrologers,
      onlineAstrologers,
      liveCalls,
      todayCompletedCalls: todayConsultations._count.id,
      todayConsultationRevenue: todayConsultations._sum.baseCharge || 0,
      todayConsultationGst: todayConsultations._sum.gstAmount || 0,
      todayAstrologerPayout: todayConsultations._sum.astrologerEarning || 0,
      todayRechargeTotal: todayRecharges._sum.totalPaid || 0,
      todayRechargeGst: todayRecharges._sum.gstAmount || 0,
      pendingPayoutCount: pendingPayouts._count.id,
      pendingPayoutAmount: pendingPayouts._sum.amount || 0,
      openTickets,
    };
  },

  getLiveConsultations: async (mode?: ConsultationMode) => {
    return prisma.consultation.findMany({
      where: {
        status: { in: ['ACTIVE', 'RINGING'] },
        ...(mode ? { mode } : {}),
      },
      orderBy: { startedAt: 'asc' },
      include: {
        user: { select: { id: true, name: true, mobile: true, walletBalance: true } },
        astrologer: { select: { id: true, expertId: true, name: true, level: true } },
      },
    });
  },

  getConsultationById: async (id: string) => {
    return prisma.consultation.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, name: true, mobile: true, email: true, walletBalance: true, isNewUserOffer: true },
        },
        astrologer: {
          select: { id: true, expertId: true, name: true, mobile: true, level: true, rating: true },
        },
        quotations: true,
        events: { orderBy: { createdAt: 'asc' } },
      },
    });
  },

  forceEndConsultation: async (
    id: string,
    data: {
      durationSeconds: number;
      baseCharge: number;
      gstAmount: number;
      astrologerEarning: number;
    }
  ) => {
    return prisma.consultation.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        endReason: 'ADMIN_FORCE_ENDED',
        endedAt: new Date(),
        durationSeconds: data.durationSeconds,
        baseCharge: data.baseCharge,
        gstAmount: data.gstAmount,
        astrologerEarning: data.astrologerEarning,
      },
      include: {
        user: { select: { id: true, name: true, mobile: true, walletBalance: true } },
        astrologer: { select: { id: true, expertId: true, name: true, level: true } },
      },
    });
  },

  listAstrologers: async (params: {
  status?: AstrologerStatus;
  level?: AstrologerLevel;
  search?: string;
  q?: string;
  limit?: number;
  cursor?: string;
}) => {
  const { limit, cursor } = parsePagination(
    {
      limit: params.limit,
      cursor: params.cursor,
    },
    20,
    100
  );

  const search = params.search?.trim() || params.q?.trim();

  const filters: Prisma.AstrologerWhereInput[] = [];

  if (params.status) {
    filters.push({ status: params.status });
  }

  if (params.level) {
    filters.push({ level: params.level });
  }

  if (search) {
    filters.push({
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { mobile: { contains: search } },
        { email: { contains: search, mode: 'insensitive' } },
        { expertId: { contains: search, mode: 'insensitive' } },
      ],
    });
  }

  const paginationFilter = cursorWhere(cursor);

  if (paginationFilter) {
    filters.push(paginationFilter);
  }

  const where: Prisma.AstrologerWhereInput = filters.length
    ? { AND: filters }
    : {};

  const [rankedAstrologers, fetchedItems] = await Promise.all([
    prisma.astrologer.findMany({
      orderBy: [
        { priorityScore: 'desc' },
        { createdAt: 'desc' },
        { id: 'desc' },
      ],
      select: { id: true },
    }),

    prisma.astrologer.findMany({
      where,
      orderBy: [
        { createdAt: 'desc' },
        { id: 'desc' },
      ],
      take: limit + 1,
      include: {
        documents: true,
        _count: {
          select: {
            consultations: true,
            payouts: true,
          },
        },
      },
    }),
  ]);

  const priorityMap = new Map(
    rankedAstrologers.map((astro, index) => [
      astro.id,
      `P${index + 1}`,
    ])
  );

  const hasMore = fetchedItems.length > limit;
  const items = fetchedItems.slice(0, limit);

  return {
    items: items.map((astro) => ({
      ...astro,
      priority: priorityMap.get(astro.id) ?? null,
    })),
    nextCursor: hasMore
      ? buildNextCursor(items, limit)
      : null,
  };
},

  getAstrologerById: async (id: string) => {
    return prisma.astrologer.findUnique({
      where: { id },
      include: {
        documents: true,
        availabilitySlots: true,
        payouts: { orderBy: { createdAt: 'desc' }, take: 10 },
        consultations: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });
  },

  updateAstrologerStatus: async (id: string, status: AstrologerStatus, note?: string) => {
    return prisma.astrologer.update({
      where: { id },
      data: {
        status,
        ...(status === 'ACTIVE'
          ? { approvedAt: new Date(), verificationNote: note || null, rejectedReason: null }
          : {}),
        ...(status === 'REJECTED' ? { rejectedReason: note || 'Rejected by admin' } : {}),
        ...(status === 'INACTIVE' ? { isOnline: false, verificationNote: note || null } : {}),
      },
    });
  },

  updateAstrologerConfig: async (
    id: string,
    data: {
      level?: AstrologerLevel;
      priorityScore?: number;
      consultationRatePerMin?: number;
      chatRatePerMin?: number;
      videoRatePerMin?: number;
    }
  ) => {
    return prisma.astrologer.update({ where: { id }, data });
  },

  reviewAstrologerDocument: async (docId: string, status: DocumentStatus, note?: string) => {
    return prisma.astrologerDocument.update({
      where: { id: docId },
      data: { status, note: note || null, reviewedAt: new Date() },
    });
  },

  listUsers: async (params: { status?: UserStatus; q?: string }) => {
    return prisma.user.findMany({
      where: {
        deletedAt: null,
        ...(params.status ? { status: params.status } : {}),
        ...(params.q
          ? {
              OR: [
                { name: { contains: params.q, mode: 'insensitive' } },
                { mobile: { contains: params.q } },
                { email: { contains: params.q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        mobile: true,
        name: true,
        email: true,
        status: true,
        walletBalance: true,
        isNewUserOffer: true,
        isSpecialVideo: true,
        lastLoginAt: true,
        createdAt: true,
        _count: { select: { consultations: true, ledgerEntries: true } },
      },
    });
  },

  getUserById: async (id: string) => {
    return prisma.user.findUnique({
      where: { id },
      include: {
        ledgerEntries: { orderBy: { createdAt: 'desc' }, take: 20 },
        consultations: {
          orderBy: { createdAt: 'desc' },
          take: 15,
          include: { astrologer: { select: { id: true, name: true, expertId: true } } },
        },
        quotations: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });
  },

  updateUserStatus: async (id: string, status: UserStatus, isSpecialVideo?: boolean) => {
    return prisma.user.update({
      where: { id },
      data: {
        status,
        ...(typeof isSpecialVideo === 'boolean' ? { isSpecialVideo } : {}),
      },
    });
  },

  adjustUserWallet: async (params: {
    userId: string;
    amount: number;
    direction: LedgerDirection;
    description: string;
    adminId?: string;
  }) => {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: params.userId } });
      if (!user) throw new Error('User not found');

      const delta = params.direction === 'CREDIT' ? params.amount : -params.amount;
      const newBalance = +(user.walletBalance + delta).toFixed(2);
      if (newBalance < 0) throw new Error('Insufficient user wallet balance for debit');

      const updatedUser = await tx.user.update({
        where: { id: params.userId },
        data: { walletBalance: newBalance },
      });

      const ledgerType: LedgerType = params.direction === 'CREDIT' ? 'REFUND' : 'CONSULTATION_DEBIT';
      const entry = await tx.walletLedger.create({
        data: {
          userId: params.userId,
          type: ledgerType,
          direction: params.direction,
          status: 'COMPLETED',
          sourceType: 'ADMIN_ADJUSTMENT',
          sourceId: params.adminId || 'ADMIN',
          baseAmount: params.amount,
          gstAmount: 0,
          totalPaid: params.amount,
          balanceAfter: newBalance,
          description: params.description,
        },
      });

      return { user: updatedUser, entry };
    });
  },

  getFinanceSummary: async (from?: Date, to?: Date) => {
    const dateFilter = from || to ? { gte: from, lte: to } : undefined;
    const [consultations, recharges, payouts, recentLedger] = await Promise.all([
      prisma.consultation.aggregate({
        where: { status: 'COMPLETED', ...(dateFilter ? { endedAt: dateFilter } : {}) },
        _count: { id: true },
        _sum: { baseCharge: true, gstAmount: true, astrologerEarning: true },
      }),
      prisma.walletLedger.aggregate({
        where: { type: 'RECHARGE', status: 'COMPLETED', ...(dateFilter ? { createdAt: dateFilter } : {}) },
        _count: { id: true },
        _sum: { baseAmount: true, gstAmount: true, totalPaid: true },
      }),
      prisma.payout.groupBy({
        by: ['status'],
        _count: { id: true },
        _sum: { amount: true },
      }),
      prisma.walletLedger.findMany({
        orderBy: { createdAt: 'desc' },
        take: 25,
        include: { user: { select: { id: true, name: true, mobile: true } } },
      }),
    ]);

    const grossConsultation = consultations._sum.baseCharge || 0;
    const astrologerShare = consultations._sum.astrologerEarning || 0;

    return {
      consultations: {
        count: consultations._count.id,
        grossBaseCharge: grossConsultation,
        gstCollected: consultations._sum.gstAmount || 0,
        astrologerEarnings: astrologerShare,
        netPlatformMargin: +(grossConsultation - astrologerShare).toFixed(2),
      },
      recharges: {
        count: recharges._count.id,
        baseAmount: recharges._sum.baseAmount || 0,
        gstCollected: recharges._sum.gstAmount || 0,
        totalCollected: recharges._sum.totalPaid || 0,
      },
      payoutsByStatus: payouts,
      recentLedger,
    };
  },

  listPayouts: async (status?: PayoutStatus) => {
    return prisma.payout.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        astrologer: {
          select: { id: true, expertId: true, name: true, mobile: true, bankOrUpi: true, level: true },
        },
      },
    });
  },

  updatePayoutStatus: async (id: string, status: PayoutStatus, reference?: string) => {
    return prisma.payout.update({
      where: { id },
      data: {
        status,
        ...(reference ? { reference } : {}),
        ...(status === 'PAID' ? { paidAt: new Date() } : {}),
      },
    });
  },

  listRemediesAndQuotations: async () => {
    const [catalog, quotations] = await Promise.all([
      prisma.remedy.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.remedyQuotation.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: {
          user: { select: { id: true, name: true, mobile: true } },
          astrologer: { select: { id: true, name: true, expertId: true } },
        },
      }),
    ]);
    return { catalog, quotations };
  },

  createRemedy: async (data: {
    title: string;
    description: string;
    type: RemedyType;
    isFree: boolean;
  }) => {
    return prisma.remedy.create({ data });
  },

  updateRemedy: async (
    id: string,
    data: { title?: string; description?: string; active?: boolean; isFree?: boolean }
  ) => {
    return prisma.remedy.update({ where: { id }, data });
  },

  listSupportTickets: async (status?: TicketStatus) => {
    return prisma.supportTicket.findMany({
      where: status ? { status } : undefined,
      orderBy: { updatedAt: 'desc' },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
  },

  replySupportTicket: async (ticketId: string, adminId: string, body: string) => {
    const [message] = await prisma.$transaction([
      prisma.supportMessage.create({
        data: { ticketId, senderId: adminId, senderRole: 'ADMIN', body },
      }),
      prisma.supportTicket.update({
        where: { id: ticketId },
        data: { status: 'IN_PROGRESS' },
      }),
    ]);
    return message;
  },

  updateSupportTicketStatus: async (ticketId: string, status: TicketStatus) => {
    return prisma.supportTicket.update({ where: { id: ticketId }, data: { status } });
  },

  getPlatformSettings: async () => {
    return prisma.platformSettings.upsert({
      where: { id: 'default' },
      update: {},
      create: { id: 'default' },
    });
  },

  updatePlatformSettings: async (data: Prisma.PlatformSettingsUpdateInput) => {
    return prisma.platformSettings.upsert({
      where: { id: 'default' },
      update: data,
      create: { id: 'default', ...(data as Prisma.PlatformSettingsCreateInput) },
    });
  },
};


