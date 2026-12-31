import { Prisma } from '@prisma/client';
import { prisma } from '../config/database.config';
import { envConfig } from '../config/env.config';
import { astrologyProvider, locationProvider } from '../providers';
import { HttpError } from '../lib/http';
import { sha256 } from '../lib/security';
import { fetchDivineKundali } from '../providers/divine';

const signs = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const nakshatras = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya'];

function deriveKundali(dob: string, birthTime: string, birthPlace: string, timeUnknown: boolean) {
  const seed = sha256(`${dob}|${birthTime}|${birthPlace}`);
  const lagna = signs[parseInt(seed.slice(0, 2), 16) % signs.length];
  const moonSign = signs[parseInt(seed.slice(2, 4), 16) % signs.length];
  const sunSign = signs[parseInt(seed.slice(4, 6), 16) % signs.length];
  return {
    lagna,
    moonSign,
    sunSign,
    nakshatra: nakshatras[parseInt(seed.slice(6, 8), 16) % nakshatras.length],
    ascendant: lagna,
    houses: signs.map((sign, index) => ({ house: index + 1, sign, strength: (parseInt(seed.slice(index % 8, (index % 8) + 2), 16) % 100) + 1 })),
    timeUnknown,
    generatedAt: new Date().toISOString(),
  };
}

function deriveShani(dob: string) {
  const seed = sha256(dob);
  const phase = (parseInt(seed.slice(0, 2), 16) % 3) + 1;
  return { status: `Sade Sati - ${phase === 1 ? '1st' : phase === 2 ? '2nd' : '3rd'} phase`, phase, note: 'Calculated deterministically in dev; Swiss Ephemeris can replace this adapter.' };
}

async function resolveLocation(place: string) {
  if (envConfig.locationProvider !== 'google') {
    if (envConfig.isDev) return { latitude: 0, longitude: 0, timezone: 5.5, formattedAddress: place };
    throw new Error('Location provider is not configured');
  }
  return locationProvider.resolve(place);
}

async function providerKundali(input: { dob: string; birthTime: string; birthPlace: string; timeUnknown: boolean }) {
  if (envConfig.astrologyProvider !== 'astrologyapi') {
    if (envConfig.isDev) return deriveKundali(input.dob, input.birthTime, input.birthPlace, input.timeUnknown);
    throw new Error('Astrology provider is not configured');
  }
  const location = await resolveLocation(input.birthPlace);
  const raw = await astrologyProvider.getKundali({
    dob: input.dob,
    birthTime: input.birthTime,
    birthPlace: input.birthPlace,
    latitude: location.latitude,
    longitude: location.longitude,
    timezone: location.timezone,
    timeUnknown: input.timeUnknown,
  });
  const data = (raw as any)?.data || raw;
  return {
    provider: 'ASTROLOGY_API',
    raw: data,
    lagna: data?.lagna || data?.ascendant || data?.ascendant_report?.ascendant || 'Unknown',
    moonSign: data?.moon_sign || data?.moonSign || data?.moon_sign_name || 'Unknown',
    sunSign: data?.sun_sign || data?.sunSign || data?.sun_sign_name || 'Unknown',
    nakshatra: data?.nakshatra || data?.nakshatra_name || 'Unknown',
    ascendant: data?.ascendant || data?.lagna || 'Unknown',
    houses: Array.isArray(data?.houses) ? data.houses : [],
    planets: data?.planet_details || data?.planets || [],
    dasha: data?.dasha || data?.dasha_periods || [],
    panchang: data?.panchang || {},
    timeUnknown: input.timeUnknown,
    generatedAt: new Date().toISOString(),
  };
}

function presentUser(user: any) {
  return {
    ...user,
    preferences: {
      language: user.language,
      notificationTime: user.notificationTime,
      dailyHoroscope: user.dailyHoroscope,
    },
  };
}

export const userService = {
  async getMe(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.deletedAt) throw new HttpError(404, 'User not found');
    return presentUser(user);
  },

  async patchMe(userId: string, input: { name?: string }) {
    const user = await prisma.user.update({ where: { id: userId }, data: { name: input.name } });
    return presentUser(user);
  },

  async saveBirthDetails(userId: string, input: { name?: string; dob: string; birthTime: string; birthPlace: string; gender: string; timeUnknown?: boolean }) {
    const timeUnknown = input.timeUnknown === true || input.birthTime === 'UNKNOWN';
    const location = await resolveLocation(input.birthPlace);
    const divineKundali = await fetchDivineKundali({
      name: input.name,
      dob: input.dob,
      birthTime: input.birthTime,
      birthPlace: input.birthPlace,
      gender: input.gender,
      timeUnknown,
    });
    const fallbackKundali = deriveKundali(input.dob, input.birthTime, input.birthPlace, timeUnknown);
    const kundali = divineKundali ? { ...fallbackKundali, ...divineKundali } : fallbackKundali;
    const shaniDetails = deriveShani(input.dob);
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        name: input.name,
        dob: input.dob,
        birthTime: input.birthTime,
        birthPlace: input.birthPlace,
        gender: input.gender,
        birthLat: location.latitude,
        birthLng: location.longitude,
        timezone: String(location.timezone),
        kundaliJson: kundali as unknown as Prisma.InputJsonValue,
        shaniDetails: shaniDetails as unknown as Prisma.InputJsonValue,
        profileCompleted: true,
      },
    });
    await prisma.kundaliRecord.upsert({
      where: { userId },
      update: { data: kundali as unknown as Prisma.InputJsonValue, generatedAt: new Date() },
      create: { userId, data: kundali as unknown as Prisma.InputJsonValue },
    });
    return { profile: presentUser(user), kundali, shaniDetails };
  },

  async patchPreferences(userId: string, input: { language?: string; notificationTime?: string; dailyHoroscope?: boolean }) {
    const user = await prisma.user.update({ where: { id: userId }, data: input });
    return { language: user.language, notificationTime: user.notificationTime, dailyHoroscope: user.dailyHoroscope };
  },

  async getKundali(userId: string) {
    const record = await prisma.kundaliRecord.findUnique({ where: { userId } });
    if (record) return record.data;
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { kundaliJson: true, dob: true, birthTime: true, birthPlace: true } });
    if (!user) throw new HttpError(404, 'User not found');
    if (user.kundaliJson) return user.kundaliJson;
    if (!user.dob || !user.birthPlace) throw new HttpError(404, 'Birth details not saved');
    const location = await resolveLocation(user.birthPlace);
    return providerKundali({ dob: user.dob, birthTime: user.birthTime || 'UNKNOWN', birthPlace: user.birthPlace, timeUnknown: !user.birthTime });
  },

  async dailyContent(date?: string, rashi?: string) {
    const day = date || new Date().toISOString().slice(0, 10);
    const sign = rashi || 'Aries';
    if (envConfig.astrologyProvider === 'astrologyapi') {
      const raw = await astrologyProvider.getDailyHoroscope({ date: day, rashi: sign });
      const data = (raw as any)?.data || raw;
      return {
        date: day,
        rashi: sign,
        horoscope: data?.prediction || data?.horoscope || data?.description || '',
        luckyColor: data?.lucky_color || data?.luckyColor || '',
        luckyNumber: data?.lucky_number || data?.luckyNumber || undefined,
        compatibility: data?.compatibility || '',
        tips: Array.isArray(data?.tips) ? data.tips : [],
        raw: data,
      };
    }
    const seed = sha256(`${day}|${sign}`);
    const number = (parseInt(seed.slice(0, 2), 16) % 9) + 1;
    return {
      date: day,
      rashi: sign,
      horoscope: `Today favours clear communication and steady progress for ${sign}. Important decisions taken after midday are likely to hold.`,
      luckyColor: ['Gold', 'Green', 'Blue', 'Red', 'White'][parseInt(seed.slice(2, 4), 16) % 5],
      luckyNumber: number,
      compatibility: signs[(signs.indexOf(sign) + 6) % signs.length],
      tips: ['Chant your mantra for 11 minutes', 'Avoid arguments in the afternoon', 'Donate something small before sunset'],
    };
  },

  async offers(audience?: string) {
    const settings = await prisma.platformSettings.upsert({ where: { id: 'default' }, update: {}, create: { id: 'default' } });
    const items = [
      {
        id: 'new-user-first-call',
        title: 'First consultation at a special price',
        description: `${settings.newUserOfferMinutes} minutes for Rs ${settings.newUserOfferPrice}`,
        audience: 'NEW_USER',
        minutes: settings.newUserOfferMinutes,
        price: settings.newUserOfferPrice,
        currency: settings.currency,
      },
      {
        id: 'wallet-recharge',
        title: 'Recharge your wallet',
        description: `Minimum recharge Rs ${settings.minRechargeAmount}`,
        audience: 'ALL',
        minAmount: settings.minRechargeAmount,
        currency: settings.currency,
      },
    ];
    return { items: audience ? items.filter((item) => item.audience === audience || item.audience === 'ALL') : items };
  },

  async supportConfig(audience?: string) {
    const settings = await prisma.platformSettings.upsert({ where: { id: 'default' }, update: {}, create: { id: 'default' } });
    return {
      audience: audience || 'USER',
      email: settings.supportEmail || envConfig.supportEmail,
      phone: settings.supportPhone || envConfig.supportPhone,
      responseSla: settings.responseSlaHours || envConfig.supportResponseSlaHours,
      responseSlaHours: settings.responseSlaHours || envConfig.supportResponseSlaHours,
      faqUrl: settings.faqUrl || envConfig.supportFaqUrl,
    };
  },
};
