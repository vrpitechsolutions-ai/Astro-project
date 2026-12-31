import { apiClient } from '../lib/api/client';
import type { AddNoteDto, Consultation, ConsultationHistory, ConsultationListParams, CreateConsultationDto, Kundali, Message, RateConsultationDto, SaveSummaryDto, SendMessageDto } from '../lib/api/types';

type ConsultationListResponse = {
  items: ConsultationHistory[];
  pagination: {
    nextCursor: string | null;
    hasMore: boolean;
  };
};

export const consultationService = {
  create(payload: CreateConsultationDto) {
    return apiClient.post<Consultation>('/consultations', payload);
  },
  getQueue() {
    return apiClient.get<{ items: Consultation[] }>('/consultations/queue');
  },
  accept(id: string) {
    return apiClient.post<Consultation>(`/consultations/${id}/accept`, {});
  },
  reject(id: string) {
    return apiClient.post<Consultation>(`/consultations/${id}/reject`, {});
  },
  getActive() {
    return apiClient.get<Consultation | null>('/consultations/active');
  },
  get(id: string) {
    return apiClient.get<Consultation>(`/consultations/${id}`);
  },
  cancel(id: string) {
    return apiClient.patch<Consultation>(`/consultations/${id}/cancel`, {});
  },
  end(id: string) {
    return apiClient.post<unknown>(`/consultations/${id}/end`, {});
  },
  rate(id: string, payload: RateConsultationDto) {
    return apiClient.post<Consultation>(`/consultations/${id}/rate`, payload);
  },
  saveSummary(id: string, payload: SaveSummaryDto) {
    return apiClient.post<Consultation>(`/consultations/${id}/summary`, payload);
  },
  getMessages(id: string) {
    return apiClient.get<{ items: Message[] }>(`/consultations/${id}/messages`);
  },
  sendMessage(id: string, body: string | SendMessageDto) {
    const payload: SendMessageDto = typeof body === 'string' ? { body } : body;
    return apiClient.post<Message>(`/consultations/${id}/messages`, payload);
  },
  getKundali(id: string) {
    return apiClient.get<Kundali>(`/consultations/${id}/kundali`);
  },
  getHistory(id: string) {
    return apiClient.get<{ items: ConsultationHistory[] }>(`/consultations/${id}/history`);
  },
  addNote(id: string, payload: AddNoteDto) {
    return apiClient.post<unknown>(`/consultations/${id}/notes`, payload);
  },
  list(params: ConsultationListParams = {}) {
    return apiClient.get<ConsultationListResponse>('/consultations', params);
  },
};
