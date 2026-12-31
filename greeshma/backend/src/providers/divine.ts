import { envConfig } from '../config/env.config';

export interface DivineKundaliInput {
  name?: string;
  dob: string; // YYYY-MM-DD
  birthTime: string; // HH:mm or UNKNOWN
  birthPlace: string;
  gender?: string;
  timeUnknown: boolean;
}

export async function fetchDivineKundali(input: DivineKundaliInput): Promise<Record<string, any> | null> {
  if (!envConfig.divineApiKey || !envConfig.divineAccessToken) {
    return null;
  }

  try {
    const [yearStr, monthStr, dayStr] = input.dob.split('-');
    const year = Number(yearStr) || 1995;
    const month = Number(monthStr) || 1;
    const day = Number(dayStr) || 1;

    let hour = 12;
    let min = 0;
    if (!input.timeUnknown && input.birthTime && input.birthTime.includes(':')) {
      const [h, m] = input.birthTime.split(':');
      hour = Number(h) || 12;
      min = Number(m) || 0;
    }

    const body = {
      api_key: envConfig.divineApiKey,
      full_name: input.name || 'User',
      day,
      month,
      year,
      hour,
      min,
      sec: 0,
      gender: (input.gender || 'male').toLowerCase(),
      place: input.birthPlace || 'New Delhi, India',
      lat: 28.6139,
      lon: 77.209,
      tzone: 5.5,
    };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const response = await fetch('https://astroapi-3.divineapi.com/indian-api/v1/basic-astro-details', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${envConfig.divineAccessToken}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!response.ok) {
      return null;
    }

    const json = (await response.json()) as any;
    const data = json?.data;
    if (!data) return null;

    return {
      lagna: data.ascendant || data.lagna || 'Aries',
      moonSign: data.moon_sign || data.rashi || 'Aries',
      sunSign: data.sun_sign || 'Aries',
      nakshatra: data.nakshatra || 'Ashwini',
      ascendant: data.ascendant || data.lagna || 'Aries',
      timeUnknown: input.timeUnknown,
      source: 'divineapi',
      rawDivineData: data,
      generatedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
