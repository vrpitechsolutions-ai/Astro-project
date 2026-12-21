import { apiClient } from '../lib/api/client';
import type { AstrologerDetail, AstrologerListParams, AstrologerMe, Availability, Earnings, NotificationListResponse, Paginated, PatchAstrologerMeDto, PatchAvailabilityDto, Payout, Performance, Review } from '../lib/api/types';

export const astrologerService = {
  list(params: AstrologerListParams = {}) {
    return apiClient.get<Paginated<import('../lib/api/types').AstrologerCard>>('/astrologers', params);
  },
  getById(id: string) {
    return apiClient.get<AstrologerDetail>(`/astrologers/${id}`);
  },
  getReviews(id: string) {
    return apiClient.get<{ items: Review[] }>(`/astrologers/${id}/reviews`);
  },
  getMe() {
    return apiClient.get<AstrologerMe>('/astrologers/me');
  },
  patchMe(payload: PatchAstrologerMeDto) {
    return apiClient.patch<AstrologerMe>('/astrologers/me', payload);
  },
  getAvailability() {
    return apiClient.get<Availability>('/astrologers/me/availability');
  },
  patchAvailability(payload: PatchAvailabilityDto) {
    return apiClient.patch<Availability>('/astrologers/me/availability', payload);
  },
  takeBreak(minutes: number) {
    return apiClient.post<Availability>('/astrologers/me/break', { minutes });
  },
  getPerformance() {
    return apiClient.get<Performance>('/astrologers/me/performance', { range: '7d' });
  },
  getEarnings() {
    return apiClient.get<Earnings>('/astrologers/me/earnings', { range: '30d' });
  },
  getPayouts() {
    return apiClient.get<Paginated<Payout>>('/astrologers/me/payouts');
  },
  getStatement(id: string) {
    return apiClient.get<unknown>(`/astrologers/me/payouts/${id}/statement`);
  },
  getNotifications() {
    return apiClient.get<NotificationListResponse>('/astrologers/me/notifications');
  },
  markNotificationsRead() {
    return apiClient.post<{ unreadCount: number }>('/astrologers/me/notifications/read-all', {});
  },
};
