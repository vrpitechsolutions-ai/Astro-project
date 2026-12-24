export interface CreateCallInput {
  consultationId: string;
  mode: "AUDIO" | "VIDEO";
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

export const callProvider: CallProviderAdapter = {
  async createCall(input) {
    return {
      provider: "mock",
      providerCallId: `mock_${input.consultationId}`,
      channelName: `consultation_${input.consultationId}`,
      token: null,
    };
  },

  async endCall(_providerCallId) {
    return;
  },
};