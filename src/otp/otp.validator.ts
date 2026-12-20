export function validateIndianPhone(phone: string): boolean {
  return /^91[6-9]\d{9}$/.test(phone);
}

export function validateOtp(otp: string): boolean {
  return /^\d{6}$/.test(otp);
}

export function normalizeIndianPhone(phone: string): string {
  const cleaned = phone.replace(/[\s-]/g, "");

  if (/^[6-9]\d{9}$/.test(cleaned)) {
    return `91${cleaned}`;
  }

  if (/^\+91[6-9]\d{9}$/.test(cleaned)) {
    return cleaned.substring(1);
  }

  if (/^91[6-9]\d{9}$/.test(cleaned)) {
    return cleaned;
  }

  throw new Error("Invalid Indian mobile number");
}