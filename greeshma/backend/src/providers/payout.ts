import { envConfig } from '../config/env.config';

export interface PayoutDisbursementInput {
  payoutId: string;
  amount: number;
  currency: string;
  fundAccountId: string;
  referenceId: string;
}

export interface PayoutDisbursementResult {
  providerReference: string;
  status: string;
}

export interface PayoutProviderAdapter {
  readonly name: string;
  disburse(input: PayoutDisbursementInput): Promise<PayoutDisbursementResult>;
}

const mockProvider: PayoutProviderAdapter = {
  name: 'MOCK',
  async disburse(input) {
    return {
      providerReference: `mock-payout-${input.payoutId}`,
      status: 'PROCESSING',
    };
  },
};

const razorpayXProvider: PayoutProviderAdapter = {
  name: 'RAZORPAYX',
  async disburse(input) {
    if (!envConfig.razorpayXKeyId || !envConfig.razorpayXKeySecret || !envConfig.razorpayXAccountNumber) {
      if (envConfig.isDev) return mockProvider.disburse(input);
      throw new Error('RazorpayX credentials are not configured');
    }

    const auth = Buffer.from(`${envConfig.razorpayXKeyId}:${envConfig.razorpayXKeySecret}`).toString('base64');
    const response = await fetch('https://api.razorpay.com/v1/payouts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${auth}`,
        'X-Payout-Idempotency': input.referenceId,
      },
      body: JSON.stringify({
        account_number: envConfig.razorpayXAccountNumber,
        fund_account_id: input.fundAccountId,
        amount: Math.round(input.amount * 100),
        currency: input.currency,
        mode: 'IMPS',
        purpose: 'payout',
        queue_if_low_balance: true,
        reference_id: input.referenceId,
      }),
    });

    const body = await response.json() as { id?: string; status?: string; error?: { description?: string } };
    if (!response.ok) {
      throw new Error(`RazorpayX payout failed with status ${response.status}${body.error?.description ? `: ${body.error.description}` : ''}`);
    }
    if (!body.id) throw new Error('RazorpayX payout response did not include an id');
    return { providerReference: body.id, status: body.status || 'processing' };
  },
};

export const payoutProvider: PayoutProviderAdapter =
  envConfig.payoutProvider === 'razorpayx' ? razorpayXProvider : mockProvider;
