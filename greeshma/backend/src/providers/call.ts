import { envConfig } from '../config/env.config';

const agoraToken = require('agora-token') as {
  RtcRole: { PUBLISHER: number };
  RtcTokenBuilder: {
    buildTokenWithUid(
      appId: string,
      appCertificate: string,
      channelName: string,
      uid: number,
      role: number,
      expirationInSeconds: number,
    ): string;
  };
};

export interface CreateCallInput {
  consultationId: string;
  mode: 'AUDIO' | 'VIDEO';
  userId: string;
  astrologerId: string;
}

export interface CreateCallResult {
  provider: string;
  providerCallId: string;
  channelName: string;
  token: string | null;
}

export interface CallProviderAdapter {
  createCall(input: CreateCallInput): Promise<CreateCallResult>;
  endCall(providerCallId: string): Promise<void>;
}

const mockProvider: CallProviderAdapter = {
  async createCall(input) {
    return {
      provider: 'mock',
      providerCallId: `mock_${input.consultationId}`,
      channelName: `consultation_${input.consultationId}`,
      token: null,
    };
  },
  async endCall(_providerCallId) {
    return;
  },
};

const agoraProvider: CallProviderAdapter = {
  async createCall(input) {
    if (!envConfig.agoraAppId || !envConfig.agoraAppCertificate) {
      if (envConfig.isDev) return mockProvider.createCall(input);
      throw new Error('Agora credentials are not configured');
    }
    const channelName = `consultation_${input.consultationId}`;
    const token = agoraToken.RtcTokenBuilder.buildTokenWithUid(
      envConfig.agoraAppId,
      envConfig.agoraAppCertificate,
      channelName,
      0,
      agoraToken.RtcRole.PUBLISHER,
      3600,
    );
    return {
      provider: 'agora',
      providerCallId: channelName,
      channelName,
      token,
    };
  },
  async endCall(_providerCallId) {
    return;
  },
};

export const callProvider: CallProviderAdapter =
  envConfig.callProvider === 'agora' ? agoraProvider : mockProvider;
