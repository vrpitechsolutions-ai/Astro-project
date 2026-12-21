import { apiClient } from '../lib/api/client';
import type { CreateTicketDto, SupportConfig, SupportTicket } from '../lib/api/types';

export const supportService = {
  getConfig(audience?: 'USER' | 'ASTROLOGER') {
    return apiClient.get<SupportConfig>('/config/support', { audience });
  },
  createTicket(payload: CreateTicketDto) {
    return apiClient.post<SupportTicket>('/support/tickets', payload);
  },
};
