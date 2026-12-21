import { apiClient } from '../lib/api/client';
import type { ConfirmRechargeResponse, Paginated, RechargeOrder, Transaction, Wallet } from '../lib/api/types';

export const walletService = {
  getMe() {
    return apiClient.get<Wallet>('/wallet/me');
  },
  getTransactions() {
    return apiClient.get<Paginated<Transaction>>('/wallet/transactions');
  },
  createRechargeOrder(amount: number, method?: string) {
    return apiClient.post<RechargeOrder>('/wallet/recharge/order', { amount, ...(method ? { method } : {}) });
  },
  confirmRecharge(orderId: string, providerReference?: string) {
    return apiClient.post<ConfirmRechargeResponse>('/wallet/recharge/confirm', { orderId, ...(providerReference ? { providerReference } : {}) });
  },
};
