import { envConfig } from '../config/env.config';

export interface KundaliInput {
  dob: string;
  birthTime: string;
  birthPlace: string;
  latitude: number;
  longitude: number;
  timezone: number;
  timeUnknown: boolean;
}

export interface DailyHoroscopeInput {
  date: string;
  rashi: string;
}

export interface AstrologyProviderAdapter {
  getKundali(input: KundaliInput): Promise<unknown>;
  getDailyHoroscope(input: DailyHoroscopeInput): Promise<unknown>;
}

function authHeader() {
  return `Basic ${Buffer.from(`${envConfig.astrologyApiUserId}:${envConfig.astrologyApiKey}`).toString('base64')}`;
}

function parseDate(dob: string) {
  const [year, month, day] = dob.split('-').map(Number);
  return { day, month, year };
}

function parseTime(birthTime: string) {
  if (!birthTime || birthTime === 'UNKNOWN') return { hour: 12, min: 0 };
  const [hour, min] = birthTime.split(':').map(Number);
  return { hour: Number.isFinite(hour) ? hour : 12, min: Number.isFinite(min) ? min : 0 };
}

const astrologyApiProvider: AstrologyProviderAdapter = {
  async getKundali(input) {
    if (!envConfig.astrologyApiUserId || !envConfig.astrologyApiKey) {
      throw new Error('AstrologyAPI credentials are not configured');
    }
    const date = parseDate(input.dob);
    const time = parseTime(input.birthTime);
    const response = await fetch(`${envConfig.astrologyApiUrl}/kundli`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: authHeader() },
      body: JSON.stringify({
        ...date,
        ...time,
        lat: input.latitude,
        lon: input.longitude,
        tzone: input.timezone,
      }),
    });
    if (!response.ok) throw new Error(`AstrologyAPI Kundli failed with status ${response.status}`);
    return response.json();
  },
  async getDailyHoroscope(input) {
    if (!envConfig.astrologyApiUserId || !envConfig.astrologyApiKey) {
      throw new Error('AstrologyAPI credentials are not configured');
    }
    const response = await fetch(`${envConfig.astrologyApiUrl}/horoscope_prediction/daily/sun_sign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: authHeader() },
      body: JSON.stringify({ sun_sign: input.rashi }),
    });
    if (!response.ok) throw new Error(`AstrologyAPI horoscope failed with status ${response.status}`);
    return response.json();
  },
};

const mockProvider: AstrologyProviderAdapter = {
  async getKundali() {
    throw new Error('Astrology provider is not configured');
  },
  async getDailyHoroscope() {
    throw new Error('Astrology provider is not configured');
  },
};

export const astrologyProvider: AstrologyProviderAdapter =
  envConfig.astrologyProvider === 'astrologyapi' ? astrologyApiProvider : mockProvider;
