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

const msg91Provider: OtpProviderAdapter = {
  name: 'MSG91',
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

function toE164(mobile: string) {
  const digits = mobile.replace(/\D/g, '');
  if (mobile.startsWith('+')) return `+${digits}`;
  return digits.length === 10 ? `+91${digits}` : `+${digits}`;
}

const twilioProvider: OtpProviderAdapter = {
  name: 'TWILIO',
  async send(input) {
    if (!envConfig.twilioAccountSid || !envConfig.twilioAuthToken || !envConfig.twilioFromNumber) {
      if (envConfig.isDev) return mockProvider.send(input);
      throw new Error('Twilio credentials are not configured');
    }

    const url = `${envConfig.twilioApiUrl.replace(/\/$/, '')}/${encodeURIComponent(envConfig.twilioAccountSid)}/Messages.json`;
    const body = new URLSearchParams({
      To: toE164(input.mobile),
      From: envConfig.twilioFromNumber,
      Body: `Your AstroConnect ${input.purpose.toLowerCase()} OTP is ${input.code}. It expires in 5 minutes.`,
    });
    const auth = Buffer.from(`${envConfig.twilioAccountSid}:${envConfig.twilioAuthToken}`).toString('base64');
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    });

    const responseBody = await response.json() as { sid?: string; code?: number; message?: string };
    if (!response.ok) {
      throw new Error(`Twilio OTP failed with status ${response.status}${responseBody.code ? ` (code ${responseBody.code})` : ''}`);
    }
    return { providerReference: responseBody.sid };
  },
};

export const otpProvider: OtpProviderAdapter =
  envConfig.otpProvider === 'twilio'
    ? twilioProvider
    : envConfig.otpProvider === 'msg91'
      ? msg91Provider
      : mockProvider;
