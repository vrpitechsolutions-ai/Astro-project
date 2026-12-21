import { apiClient } from '../lib/api/client';
import type { DailyContent, Offer, SupportConfig } from '../lib/api/types';

export const contentService = {
  getDaily(date?: string, rashi?: string) {
    return apiClient.get<DailyContent>('/content/daily', { date, rashi });
  },
  getOffers() {
    return apiClient.get<{ items: Offer[] }>('/offers', { audience: 'NEW_USER' });
  },
  getSupport(audience?: 'USER' | 'ASTROLOGER') {
    return apiClient.get<SupportConfig>('/config/support', { audience });
  },
};
