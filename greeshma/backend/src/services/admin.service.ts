import {
  AstrologerLevel,
  AstrologerStatus,
  ConsultationMode,
  DocumentStatus,
  LedgerDirection,
  PayoutStatus,
  Prisma,
  RemedyType,
  TicketStatus,
  UserStatus,
} from '@prisma/client';
import { adminRepository } from '../repositories/admin.repository';
import { getLevels } from './platform-settings.service';

export type LiveFilter = 'ALL' | 'AUDIO' | 'CHAT' | 'VIDEO' | 'FLAGGED';
export type HealthBadge = 'Normal' | 'Low balance' | 'Short call';

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const adminService = {
  getDashboard: async () => {
    const [kpis, livePreview, recentLogs] = await Promise.all([
      adminRepository.getDashboardStats(),
      adminService.getLiveMonitor('ALL'),
      adminRepository.getAuditLogs(10),
    ]);

    return {
      kpis,
      liveCallsPreview: livePreview.calls.slice(0, 5),
      recentActivity: recentLogs,
    };
  },

  getLiveMonitor: async (filter: LiveFilter = 'ALL') => {
    const modeFilter: ConsultationMode | undefined =
      filter === 'AUDIO' || filter === 'CHAT' || filter === 'VIDEO' ? filter : undefined;

    const consultations = await adminRepository.getLiveConsultations(modeFilter);
    const now = Date.now();

    const mapped = consultations.map((c) => {
      const startTime = c.startedAt ? c.startedAt.getTime() : c.createdAt.getTime();
      const durationSeconds = Math.max(0, Math.floor((now - startTime) / 1000));

      let statusBadge: HealthBadge = 'Normal';
      if (c.user.walletBalance < 20) {
        statusBadge = 'Low balance';
      } else if (durationSeconds < 60) {
        statusBadge = 'Short call';
      }

      const displayName = c.user.name
        ? c.user.name
            .trim()
            .split(' ')
            .map((part, idx) => (idx === 0 ? part : `${part[0]}.`))
            .join(' ')
        : c.user.mobile;

      return {
        id: c.id,
        mode: c.mode,
        status: c.status,
        topic: c.topic,
        userId: c.user.id,
        userName: displayName,
        userWalletBalance: c.user.walletBalance,
        astrologerId: c.astrologer.id,
        astrologerExpertId: c.astrologer.expertId,
        astrologerName: c.astrologer.name,
        astrologerLevel: c.astrologer.level,
        durationSeconds,
        duration: formatDuration(durationSeconds),
        statusBadge,
        isFlagged: statusBadge !== 'Normal',
      };
    });

    const items = filter === 'FLAGGED' ? mapped.filter((item) => item.isFlagged) : mapped;

    return {
      totalLiveCalls: items.length,
      filter,
      updatedAt: new Date().toISOString(),
      calls: items,
    };
  },

  getLiveCallDetails: async (id: string) => {
    const consultation = await adminRepository.getConsultationById(id);
    if (!consultation) throw new Error('Consultation not found');

    const settings = await adminRepository.getPlatformSettings();
    const isOngoing = consultation.status === 'ACTIVE' || consultation.status === 'RINGING';
    const endTime = consultation.endedAt ? consultation.endedAt.getTime() : Date.now();
    const startTime = consultation.startedAt
      ? consultation.startedAt.getTime()
      : consultation.createdAt.getTime();

    const durationSeconds = isOngoing
      ? Math.max(0, Math.floor((endTime - startTime) / 1000))
      : consultation.durationSeconds;

    const billableMinutes = Math.max(1, Math.ceil(durationSeconds / 60));
    const ratePerMin = consultation.ratePerMin > 0 ? consultation.ratePerMin : settings.baseRatePerMin;
       const levels = await getLevels();

    const payoutPerMin =
      levels.find((item) => item.code === consultation.astrologer.level)?.payoutPerMin ??
      levels.find((item) => item.code === 'ASSOCIATE')?.payoutPerMin ??
      0;

    const baseCharge = isOngoing ? +(billableMinutes * ratePerMin).toFixed(2) : consultation.baseCharge;
    const gstAmount = isOngoing
      ? +((baseCharge * settings.gstPercent) / 100).toFixed(2)
      : consultation.gstAmount;
    const astrologerEarning = isOngoing
      ? +(billableMinutes * payoutPerMin).toFixed(2)
      : consultation.astrologerEarning;

    let statusBadge: HealthBadge = 'Normal';
    if (consultation.user.walletBalance < 20) {
      statusBadge = 'Low balance';
    } else if (durationSeconds < 60) {
      statusBadge = 'Short call';
    }

    return {
      id: consultation.id,
      mode: consultation.mode,
      status: consultation.status,
      topic: consultation.topic,
      startedAt: consultation.startedAt,
      endedAt: consultation.endedAt,
      durationSeconds,
      duration: formatDuration(durationSeconds),
      statusBadge,
      billing: {
        ratePerMin,
        billableMinutes,
        baseCharge,
        gstAmount,
        totalCharge: +(baseCharge + gstAmount).toFixed(2),
        astrologerEarning,
      },
      user: consultation.user,
      astrologer: consultation.astrologer,
      category: consultation.category,
      isSolved: consultation.isSolved,
      aiSummary: consultation.aiSummary,
      astrologerNotes: consultation.astrologerNotes,
      quotations: consultation.quotations,
      events: consultation.events,
    };
  },

  forceEndLiveCall: async (id: string, adminId?: string) => {
    const details = await adminService.getLiveCallDetails(id);
    if (details.status !== 'ACTIVE' && details.status !== 'RINGING') {
      throw new Error(`Cannot end consultation with status ${details.status}`);
    }

    const updated = await adminRepository.forceEndConsultation(id, {
      durationSeconds: details.durationSeconds,
      baseCharge: details.billing.baseCharge,
      gstAmount: details.billing.gstAmount,
      astrologerEarning: details.billing.astrologerEarning,
    });

    await adminRepository.createAuditLog({
      actorId: adminId,
      action: 'FORCE_END_CONSULTATION',
      targetType: 'Consultation',
      targetId: id,
      metadata: { durationSeconds: details.durationSeconds, baseCharge: details.billing.baseCharge },
    });

    return { message: 'Consultation force-ended by admin', consultation: updated };
  },

listAstrologers: async (params: {
  status?: AstrologerStatus;
  level?: AstrologerLevel;
  search?: string;
  limit?: number;
  cursor?: string;
}) => {
  const result = await adminRepository.listAstrologers(params);

  return {
    total: result.items.length,
    items: result.items,
    nextCursor: result.nextCursor,
  };
},


  getAstrologerDetails: async (id: string) => {
    const astro = await adminRepository.getAstrologerById(id);
    if (!astro) throw new Error('Astrologer not found');
    return astro;
  },

  updateAstrologerStatus: async (
    id: string,
    status: AstrologerStatus,
    note?: string,
    adminId?: string
  ) => {
    const updated = await adminRepository.updateAstrologerStatus(id, status, note);
    await adminRepository.createAuditLog({
      actorId: adminId,
      action: `ASTROLOGER_STATUS_${status}`,
      targetType: 'Astrologer',
      targetId: id,
      metadata: note ? { note } : undefined,
    });
    return updated;
  },

  updateAstrologerConfig: async (
    id: string,
    data: {
      level?: AstrologerLevel;
      priorityScore?: number;
      consultationRatePerMin?: number;
      chatRatePerMin?: number;
      videoRatePerMin?: number;
    },
    adminId?: string
  ) => {
    const updated = await adminRepository.updateAstrologerConfig(id, data);
    await adminRepository.createAuditLog({
      actorId: adminId,
      action: 'ASTROLOGER_CONFIG_UPDATED',
      targetType: 'Astrologer',
      targetId: id,
      metadata: data as Prisma.InputJsonValue,
    });
    return updated;
  },

  reviewAstrologerDocument: async (
    docId: string,
    status: DocumentStatus,
    note?: string,
    adminId?: string
  ) => {
    const doc = await adminRepository.reviewAstrologerDocument(docId, status, note);
    await adminRepository.createAuditLog({
      actorId: adminId,
      action: `ASTROLOGER_DOC_${status}`,
      targetType: 'AstrologerDocument',
      targetId: docId,
    });
    return doc;
  },

  listUsers: async (status?: UserStatus, q?: string) => {
    const items = await adminRepository.listUsers({ status, q });
    return { total: items.length, items };
  },

  getUserDetails: async (id: string) => {
    const user = await adminRepository.getUserById(id);
    if (!user) throw new Error('User not found');
    return user;
  },

  updateUserStatus: async (
    id: string,
    status: UserStatus,
    isSpecialVideo?: boolean,
    adminId?: string
  ) => {
    const updated = await adminRepository.updateUserStatus(id, status, isSpecialVideo);
    await adminRepository.createAuditLog({
      actorId: adminId,
      action: `USER_STATUS_${status}`,
      targetType: 'User',
      targetId: id,
    });
    return updated;
  },

  adjustUserWallet: async (params: {
    userId: string;
    amount: number;
    direction: LedgerDirection;
    description: string;
    adminId?: string;
  }) => {
    if (!params.amount || params.amount <= 0) {
      throw new Error('Amount must be greater than zero');
    }
    const result = await adminRepository.adjustUserWallet(params);
    await adminRepository.createAuditLog({
      actorId: params.adminId,
      action: `WALLET_${params.direction}`,
      targetType: 'User',
      targetId: params.userId,
      metadata: { amount: params.amount, description: params.description },
    });
    return result;
  },

  getFinance: async (from?: string, to?: string) => {
    const fromDate = from ? new Date(from) : undefined;
    const toDate = to ? new Date(to) : undefined;
    return adminRepository.getFinanceSummary(fromDate, toDate);
  },

  listPayouts: async (status?: PayoutStatus) => {
    const items = await adminRepository.listPayouts(status);
    return { total: items.length, items };
  },

  updatePayoutStatus: async (
    id: string,
    status: PayoutStatus,
    reference?: string,
    adminId?: string
  ) => {
    const updated = await adminRepository.updatePayoutStatus(id, status, reference);
    await adminRepository.createAuditLog({
      actorId: adminId,
      action: `PAYOUT_${status}`,
      targetType: 'Payout',
      targetId: id,
      metadata: reference ? { reference } : undefined,
    });
    return updated;
  },

  getRemedies: async () => adminRepository.listRemediesAndQuotations(),

  createRemedy: async (
    data: { title: string; description: string; type?: RemedyType; isFree?: boolean },
    adminId?: string
  ) => {
    const created = await adminRepository.createRemedy({
      title: data.title,
      description: data.description,
      type: data.type || 'FREE',
      isFree: typeof data.isFree === 'boolean' ? data.isFree : true,
    });
    await adminRepository.createAuditLog({
      actorId: adminId,
      action: 'REMEDY_CREATED',
      targetType: 'Remedy',
      targetId: created.id,
    });
    return created;
  },

  updateRemedy: async (
    id: string,
    data: { title?: string; description?: string; active?: boolean; isFree?: boolean },
    adminId?: string
  ) => {
    const updated = await adminRepository.updateRemedy(id, data);
    await adminRepository.createAuditLog({
      actorId: adminId,
      action: 'REMEDY_UPDATED',
      targetType: 'Remedy',
      targetId: id,
    });
    return updated;
  },

  listSupportTickets: async (status?: TicketStatus) => {
    const items = await adminRepository.listSupportTickets(status);
    return { total: items.length, items };
  },

  replySupportTicket: async (ticketId: string, adminId: string, body: string) => {
    if (!body?.trim()) throw new Error('Reply message body is required');
    return adminRepository.replySupportTicket(ticketId, adminId, body.trim());
  },

  updateSupportTicketStatus: async (ticketId: string, status: TicketStatus, adminId?: string) => {
    const updated = await adminRepository.updateSupportTicketStatus(ticketId, status);
    await adminRepository.createAuditLog({
      actorId: adminId,
      action: `SUPPORT_TICKET_${status}`,
      targetType: 'SupportTicket',
      targetId: ticketId,
    });
    return updated;
  },

  getSettings: async () => adminRepository.getPlatformSettings(),

  updateSettings: async (data: Prisma.PlatformSettingsUpdateInput, adminId?: string) => {
    const updated = await adminRepository.updatePlatformSettings(data);
    await adminRepository.createAuditLog({
      actorId: adminId,
      action: 'PLATFORM_SETTINGS_UPDATED',
      targetType: 'PlatformSettings',
      targetId: 'default',
    });
    return updated;
  },

  getAuditLogs: async (limit?: number) => {
    const items = await adminRepository.getAuditLogs(limit || 50);
    return { total: items.length, items };
  },
};
