import { apiClient } from '../lib/api/client';
import type { CreateTicketDto, NotificationListResponse, RegisterDeviceDto, SupportConfig, SupportTicket } from '../lib/api/types';

export const notificationService = {
  list() {
    return apiClient.get<NotificationListResponse>('/notifications');
  },
  markAllRead() {
    return apiClient.post<{ unreadCount: number }>('/notifications/read-all', {});
  },
  register(token: string, platform: RegisterDeviceDto['platform']) {
    return apiClient.post<{ registered: boolean }>('/notifications/register', { token, platform });
  },
};

export const supportService = {
  getConfig(audience?: 'USER' | 'ASTROLOGER') {
    return apiClient.get<SupportConfig>('/config/support', { audience });
  },
  createTicket(payload: CreateTicketDto) {
    return apiClient.post<SupportTicket>('/support/tickets', payload);
  },
};
