import crypto from 'crypto';
import { envConfig } from '../config/env.config';

export type PaymentProviderName = 'MOCK' | 'RAZORPAY' | 'CASHFREE';

export interface CreatePaymentOrderInput {
  orderId: string;
  amount: number;
  currency: string;
  purpose: string;
  metadata?: Record<string, unknown>;
}

export interface CreatePaymentOrderResult {
  providerOrderId: string;
  paymentParams: Record<string, unknown>;
}

export interface VerifyPaymentInput {
  providerOrderId?: string | null;
  providerReference?: string | null;
  signature?: string | null;
}

export interface PaymentProviderAdapter {
  readonly name: PaymentProviderName;
  createOrder(input: CreatePaymentOrderInput): Promise<CreatePaymentOrderResult>;
  verifySignature(rawBody: string | Buffer, signature?: string | null): boolean;
  verifyPayment(input: VerifyPaymentInput): Promise<boolean>;
}

function hmacMatches(secret: string, rawBody: string | Buffer, signature?: string | null) {
  if (!signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const expectedBuffer = Buffer.from(expected, 'utf8');
  const actualBuffer = Buffer.from(signature, 'utf8');
  return expectedBuffer.length === actualBuffer.length && crypto.timingSafeEqual(expectedBuffer, actualBuffer);
}

const mockProvider: PaymentProviderAdapter = {
  name: 'MOCK',
  async createOrder(input) {
    return {
      providerOrderId: `mock_${input.orderId}`,
      paymentParams: {
        mode: 'mock',
        orderId: input.orderId,
        amount: input.amount,
        currency: input.currency,
        key: 'mock-key',
        description: input.purpose,
      },
    };
  },
  verifySignature() {
    return envConfig.isDev;
  },
  async verifyPayment() {
    return true;
  },
};

const razorpayProvider: PaymentProviderAdapter = {
  name: 'RAZORPAY',
  async createOrder(input) {
    if (!envConfig.razorpayKeyId || !envConfig.razorpayKeySecret) {
      if (envConfig.isDev) return mockProvider.createOrder(input);
      throw new Error('Razorpay credentials are not configured');
    }
    const auth = Buffer.from(`${envConfig.razorpayKeyId}:${envConfig.razorpayKeySecret}`).toString('base64');
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Basic ${auth}` },
      body: JSON.stringify({ amount: Math.round(input.amount * 100), currency: input.currency, receipt: input.orderId, notes: input.metadata || {} }),
    });
    if (!response.ok) {
      if (envConfig.isDev) return mockProvider.createOrder(input);
      throw new Error(`Razorpay order creation failed with status ${response.status}`);
    }
    const order = await response.json() as { id: string };
    return {
      providerOrderId: order.id,
      paymentParams: { key: envConfig.razorpayKeyId, orderId: order.id, amount: Math.round(input.amount * 100), currency: input.currency, mode: 'production' },
    };
  },
  verifySignature(rawBody, signature) {
    if (!envConfig.razorpayWebhookSecret) return envConfig.isDev;
    return hmacMatches(envConfig.razorpayWebhookSecret, rawBody, signature);
  },
  async verifyPayment(input) {
    if (!input.signature) return envConfig.isDev;
    const secret = envConfig.razorpayWebhookSecret || envConfig.razorpayKeySecret;
    if (!secret || !input.providerOrderId || !input.providerReference) return envConfig.isDev;
    return hmacMatches(secret, `${input.providerOrderId}|${input.providerReference}`, input.signature);
  },
};

const cashfreeProvider: PaymentProviderAdapter = {
  name: 'CASHFREE',
  async createOrder(input) {
    if (!envConfig.razorpayKeyId || !envConfig.razorpayKeySecret) {
      if (envConfig.isDev) return mockProvider.createOrder(input);
      throw new Error('Cashfree credentials are not configured');
    }
    const response = await fetch('https://api.cashfree.com/pg/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-client-id': envConfig.razorpayKeyId, 'x-client-secret': envConfig.razorpayKeySecret, 'x-api-version': '2023-08-01' },
      body: JSON.stringify({ order_id: input.orderId, order_amount: input.amount, order_currency: input.currency }),
    });
    if (!response.ok) {
      if (envConfig.isDev) return mockProvider.createOrder(input);
      throw new Error(`Cashfree order creation failed with status ${response.status}`);
    }
    const order = await response.json() as { payment_session_id?: string };
    return { providerOrderId: input.orderId, paymentParams: { mode: 'production', orderId: input.orderId, paymentSessionId: order.payment_session_id } };
  },
  verifySignature(rawBody, signature) {
    if (!envConfig.razorpayWebhookSecret) return envConfig.isDev;
    return hmacMatches(envConfig.razorpayWebhookSecret, rawBody, signature);
  },
  async verifyPayment(input) {
    return Boolean(input.providerOrderId || input.providerReference) || envConfig.isDev;
  },
};

export const paymentProvider: PaymentProviderAdapter = envConfig.paymentProvider === 'razorpay'
  ? razorpayProvider
  : envConfig.paymentProvider === 'cashfree'
    ? cashfreeProvider
    : mockProvider;
