import { AstrologerLevel } from '@prisma/client';

export function round2(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function gstFor(base: number, percent = 18) {
  return round2((base * percent) / 100);
}

export function payoutPerMin(level: AstrologerLevel, settings?: { associatePayout: number; seniorPayout: number; expertPayout: number }) {
  if (level === 'EXPERT') return settings?.expertPayout ?? 6;
  if (level === 'SENIOR') return settings?.seniorPayout ?? 5;
  return settings?.associatePayout ?? 4;
}

export function rateForMode(astro: { consultationRatePerMin: number; chatRatePerMin: number; videoRatePerMin: number }, mode: 'AUDIO' | 'CHAT' | 'VIDEO') {
  if (mode === 'CHAT') return astro.chatRatePerMin;
  if (mode === 'VIDEO') return astro.videoRatePerMin;
  return astro.consultationRatePerMin;
}

export function normalizeMobile(mobile: string) {
  const digits = String(mobile || '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function isValidMobile(mobile: string) {
  return /^[6-9]\d{9}$/.test(mobile);
}
