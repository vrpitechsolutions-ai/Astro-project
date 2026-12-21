import { apiClient } from '../lib/api/client';
import type { CreateQuoteDto, PayQuotationResponse, Quotation, Remedy, ShareQuotationResponse } from '../lib/api/types';

export const remedyService = {
  getFree() {
    return apiClient.get<{ items: Remedy[] }>('/remedies/free', { type: 'FREE' });
  },
  getSent() {
    return apiClient.get<{ items: Quotation[] }>('/remedies/sent');
  },
  getMine() {
    return apiClient.get<{ items: Quotation[] }>('/remedies/my');
  },
  createQuote(payload: CreateQuoteDto) {
    return apiClient.post<Quotation>('/remedies/quote', payload);
  },
  share(id: string) {
    return apiClient.post<ShareQuotationResponse>(`/remedies/${id}/share`, { channel: 'WHATSAPP' });
  },
  pay(id: string) {
    return apiClient.post<PayQuotationResponse>(`/remedies/${id}/pay`, {});
  },
};
