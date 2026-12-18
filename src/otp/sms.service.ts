export async function sendOtpSms(
  phone: string,
  otp: string
): Promise<void> {
  const apiKey = process.env.MSG91_AUTH_KEY;
  const templateId = process.env.MSG91_TEMPLATE_ID;

  if (!apiKey || !templateId) {
    throw new Error("MSG91 configuration missing");
  }

  const response = await fetch(
    "https://control.msg91.com/api/v5/flow/",
    {
      method: "POST",
      headers: {
        authkey: apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        template_id: templateId,
        recipients: [
          {
            mobiles: phone,
            OTP: otp,
          },
        ],
      }),
    }
  );

  if (!response.ok) {
    throw new Error("SMS delivery request failed");
  }

  const result = await response.json();

  if (result.type !== "success") {
    throw new Error("SMS provider rejected request");
  }
}