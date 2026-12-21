import { envConfig } from '../config/env.config';

export interface WhatsAppMessageInput {
  to: string;
  message: string;
  template?: string;
}

export interface WhatsAppProviderAdapter {
  readonly name: string;
  buildShareUrl(input: { mobile: string; message: string }): string;
  send(input: WhatsAppMessageInput): Promise<{ messageId?: string }>;
}

const mockProvider: WhatsAppProviderAdapter = {
  name: 'MOCK',
  buildShareUrl(input) {
    return `https://wa.me/${encodeURIComponent(input.mobile)}?text=${encodeURIComponent(input.message)}`;
  },
  async send() {
    return { messageId: `mock-wa-${Date.now()}` };
  },
};

const cloudProvider: WhatsAppProviderAdapter = {
  name: 'CLOUD',
  buildShareUrl(input) {
    return mockProvider.buildShareUrl(input);
  },
  async send(input) {
    if (!envConfig.whatsappToken || !envConfig.whatsappPhoneId) {
      if (envConfig.isDev) return mockProvider.send(input);
      throw new Error('WhatsApp credentials are not configured');
    }
    const url = `https://graph.facebook.com/${envConfig.whatsappApiVersion}/${envConfig.whatsappPhoneId}/messages`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${envConfig.whatsappToken}` },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: input.to,
        type: 'text',
        text: { body: input.message },
      }),
    });
    if (!response.ok) {
      if (envConfig.isDev) return mockProvider.send(input);
      throw new Error(`WhatsApp send failed with status ${response.status}`);
    }
    const body = await response.json() as { messages?: Array<{ id: string }> };
    return { messageId: body.messages?.[0]?.id };
  },
};

export const whatsappProvider: WhatsAppProviderAdapter = envConfig.whatsappProvider === 'cloud' ? cloudProvider : mockProvider;
