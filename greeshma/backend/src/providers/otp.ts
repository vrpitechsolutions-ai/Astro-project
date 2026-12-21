import { envConfig } from '../config/env.config';

export interface OtpSendInput {
  mobile: string;
  code: string;
  purpose: string;
  requestId: string;
}

export interface OtpSendResult {
  providerReference?: string;
  devOtp?: string;
}

export interface OtpProviderAdapter {
  readonly name: string;
  send(input: OtpSendInput): Promise<OtpSendResult>;
}

const mockProvider: OtpProviderAdapter = {
  name: 'MOCK',
  async send(input) {
    return envConfig.isDev ? { providerReference: `mock-${input.requestId}`, devOtp: input.code } : { providerReference: `mock-${input.requestId}` };
  },
};

const httpProvider: OtpProviderAdapter = {
  name: envConfig.otpProvider.toUpperCase(),
  async send(input) {
    if (!envConfig.otpApiKey) {
      if (envConfig.isDev) return mockProvider.send(input);
      throw new Error('OTP provider credentials are not configured');
    }
    const url = envConfig.otpApiUrl || 'https://control.msg91.com/api/v5/otp';
    const response = await fetch(`${url}?authkey=${encodeURIComponent(envConfig.otpApiKey)}&mobile=${encodeURIComponent(input.mobile)}&otp=${encodeURIComponent(input.code)}&sender=${encodeURIComponent(envConfig.otpSenderId)}&template_id=${encodeURIComponent(envConfig.otpTemplateId)}`, {
      method: 'GET',
      headers: { accept: 'application/json' },
    });
    if (!response.ok) throw new Error(`OTP provider failed with status ${response.status}`);
    const body = await response.json() as { request_id?: string };
    return { providerReference: body.request_id };
  },
};

export const otpProvider: OtpProviderAdapter = envConfig.otpProvider === 'mock' ? mockProvider : httpProvider;
