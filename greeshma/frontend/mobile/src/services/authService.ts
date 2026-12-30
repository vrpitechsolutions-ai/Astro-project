import { apiClient } from '../lib/api/client';
import { tokenStore } from '../lib/api/tokenStore';
import type { AuthMeResponse, LoginDto, OtpPurpose, OtpRequestResponse, OtpVerifyResponse, Role, SendOtpDto, Session, SignupDto, VerifyOtpDto } from '../lib/api/types';

export const authService = {
  requestOtp(mobile: string, role: Role, purpose?: OtpPurpose) {
    const payload: SendOtpDto = { mobile, role, ...(purpose ? { purpose } : {}) };
    return apiClient.post<OtpRequestResponse>('/auth/send-otp', payload, { auth: false });
  },
  verifyOtp(mobile: string, otp: string, role: Role, purpose?: OtpPurpose) {
    const payload: VerifyOtpDto = { mobile, otp, role, ...(purpose ? { purpose } : {}) };
    return apiClient.post<OtpVerifyResponse>('/auth/verify-otp', payload, { auth: false });
  },
  signup(payload: SignupDto) {
    return apiClient.post<Session>('/auth/signup', payload, { auth: false });
  },
  login(payload: LoginDto) {
    return apiClient.post<Session>('/auth/login', payload, { auth: false });
  },
  refresh(refreshToken?: string) {
    return apiClient.post<Session>('/auth/refresh', refreshToken ? { refreshToken } : {}, { auth: false, retryOn401: false });
  },
  async logout() {
    const refreshToken = tokenStore.getRefreshToken();
    try {
      return await apiClient.post<{ loggedOut: true }>('/auth/logout', refreshToken ? { refreshToken } : {}, { retryOn401: false });
    } finally {
      tokenStore.clear();
    }
  },
  me() {
    return apiClient.get<AuthMeResponse>('/auth/me');
  },
};
