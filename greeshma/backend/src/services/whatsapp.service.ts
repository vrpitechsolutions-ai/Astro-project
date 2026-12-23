import { envConfig } from '../config/env.config';

interface QuotationMessage {
  mobile: string;
  quoteCode: string;
  poojaName: string;
  amount: number;
  paymentLink: string;
}

export async function sendQuotationWhatsApp(
  quotation: QuotationMessage
) {
  const {
    whatsappToken,
    whatsappPhoneId,
    whatsappTemplateName,
    whatsappTemplateLanguage,
  } = envConfig;

  if (!whatsappToken || !whatsappPhoneId || !whatsappTemplateName) {
    throw new Error('WhatsApp configuration is missing');
  }

  const response = await fetch(
    `https://graph.facebook.com/v22.0/${whatsappPhoneId}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${whatsappToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: quotation.mobile,
        type: 'template',
        template: {
          name: whatsappTemplateName,
          language: {
            code: whatsappTemplateLanguage || 'en',
          },
          components: [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: quotation.quoteCode },
                { type: 'text', text: quotation.poojaName },
                { type: 'text', text: String(quotation.amount) },
                { type: 'text', text: quotation.paymentLink },
              ],
            },
          ],
        },
      }),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      `WhatsApp API error: ${JSON.stringify(result)}`
    );
  }

  return result;
}