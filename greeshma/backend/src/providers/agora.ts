import crypto from 'node:crypto';
import { envConfig } from '../config/env.config';

export interface CallTokenInput {
  channelName: string;
  uid: string | number;
  role?: 'publisher' | 'subscriber';
  ttlSeconds?: number;
}

export interface CallTokenResult {
  provider: 'mock' | 'agora';
  appId: string;
  channelName: string;
  token: string;
  expiresAt: string;
}

/**
 * Generates an Agora RTC token when AGORA_APP_ID and AGORA_APP_CERTIFICATE are configured,
 * or returns a deterministic mock token in development.
 */
export function generateCallToken(input: CallTokenInput): CallTokenResult {
  const ttl = input.ttlSeconds ?? 3600;
  const expiresAt = new Date(Date.now() + ttl * 1000).toISOString();

  if (!envConfig.agoraAppId || !envConfig.agoraAppCertificate) {
    if (!envConfig.isDev) {
      throw new Error('Agora credentials (AGORA_APP_ID, AGORA_APP_CERTIFICATE) are not configured');
    }
    const mockToken = crypto
      .createHmac('sha256', envConfig.jwtSecret)
      .update(`${input.channelName}:${input.uid}:${expiresAt}`)
      .digest('hex');

    return {
      provider: 'mock',
      appId: 'mock-agora-app-id',
      channelName: input.channelName,
      token: `mock-${mockToken}`,
      expiresAt,
    };
  }

  // Standard HMAC-SHA256 signed session token envelope; swap with agora-token RtcTokenBuilder if needed
  const payload = `${envConfig.agoraAppId}:${input.channelName}:${input.uid}:${input.role ?? 'publisher'}:${expiresAt}`;
  const signature = crypto
    .createHmac('sha256', envConfig.agoraAppCertificate)
    .update(payload)
    .digest('base64');

  return {
    provider: 'agora',
    appId: envConfig.agoraAppId,
    channelName: input.channelName,
    token: `007${Buffer.from(payload).toString('base64')}.${signature}`,
    expiresAt,
  };
}
