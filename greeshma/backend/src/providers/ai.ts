import { envConfig } from '../config/env.config';

export interface AiSummaryInput {
  text: string;
  purpose?: string;
}

export interface AiProviderAdapter {
  readonly name: string;
  summarize(input: AiSummaryInput): Promise<{ summary: string; providerReference?: string }>;
}

const mockProvider: AiProviderAdapter = {
  name: 'MOCK',
  async summarize(input) {
    const excerpt = input.text.trim().slice(0, 280);
    return {
      summary: excerpt ? `Summary draft: ${excerpt}` : 'No consultation text was provided.',
      providerReference: `mock-ai-${Date.now()}`,
    };
  },
};

const openAiCompatibleProvider: AiProviderAdapter = {
  name: 'OPENAI_COMPATIBLE',
  async summarize(input) {
    if (!envConfig.aiApiKey) {
      if (envConfig.isDev) return mockProvider.summarize(input);
      throw new Error('AI API key is not configured');
    }

    const response = await fetch(`${envConfig.aiApiUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${envConfig.aiApiKey}`,
      },
      body: JSON.stringify({
        model: envConfig.aiModel,
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content: 'Create a concise consultation summary for the next astrologer. Include key user concerns, astrologer guidance, remedies, and unresolved points. Do not invent facts.',
          },
          {
            role: 'user',
            content: input.text,
          },
        ],
      }),
    });

    const body = await response.json() as {
      id?: string;
      choices?: Array<{ message?: { content?: string } }>;
      error?: { message?: string };
    };
    if (!response.ok) {
      throw new Error(`AI summary failed with status ${response.status}${body.error?.message ? `: ${body.error.message}` : ''}`);
    }
    const summary = body.choices?.[0]?.message?.content?.trim();
    if (!summary) throw new Error('AI summary provider returned an empty response');
    return { summary, providerReference: body.id };
  },
};

export const aiProvider: AiProviderAdapter =
  envConfig.aiProvider === 'openai' ? openAiCompatibleProvider : mockProvider;
