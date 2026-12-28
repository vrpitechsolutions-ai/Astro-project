import { PrismaClient, Prisma } from '@prisma/client';
import { hashPassword } from '../src/lib/security';
import { newTotpSecret } from '../src/security';
import { envConfig } from '../src/config/env.config';

const prisma = new PrismaClient();

const astrologers = [
  {
    id: 'astro-raghav',
    expertId: 'AST-0042',
    mobile: '9000000001',
    name: 'Pandit Raghav Acharya',
    email: 'raghav@astroconnect.in',
    bio: "Trained in Varanasi's Parashari Jyotish tradition, combines birth-chart precision with practical, calm guidance on career transitions, marriage timing, and Shani Sade Sati remedies.",
    city: 'Varanasi',
    state: 'Uttar Pradesh',
    experienceYears: 14,
    languages: ['Hindi', 'English'],
    specialities: ['Vedic Astrology', 'Shani & Sade Sati', 'Career Guidance', 'Kundali Matching'],
    level: 'EXPERT' as const,
    status: 'ACTIVE' as const,
    rating: 4.9,
    totalCalls: 1420,
    avgCallMinutes: 9.2,
    priorityScore: 92,
    isOnline: true,
    audioEnabled: true,
    chatEnabled: true,
    videoEnabled: true,
    consultationRatePerMin: 10,
    chatRatePerMin: 6,
    videoRatePerMin: 15,
    isFirstCallDone: true,
    termsAccepted: true,
  },
  {
    id: 'astro-meera',
    expertId: 'AST-0043',
    mobile: '9000000002',
    name: 'Acharya Meera Vedic',
    email: 'meera@astroconnect.in',
    bio: 'Specialist in marriage timing and practical remedies with clear communication.',
    city: 'Kochi',
    state: 'Kerala',
    experienceYears: 11,
    languages: ['English', 'Malayalam', 'Hindi'],
    specialities: ['Marriage', 'Vedic Astrology', 'Remedies'],
    level: 'EXPERT' as const,
    status: 'ACTIVE' as const,
    rating: 4.8,
    totalCalls: 980,
    avgCallMinutes: 11,
    priorityScore: 86,
    isOnline: true,
    audioEnabled: true,
    chatEnabled: true,
    videoEnabled: false,
    consultationRatePerMin: 12,
    chatRatePerMin: 7,
    videoRatePerMin: 16,
    isFirstCallDone: true,
    termsAccepted: true,
  },
  {
    id: 'astro-vikram',
    expertId: 'AST-0044',
    mobile: '9000000003',
    name: 'Jyotishi Vikram',
    email: 'vikram@astroconnect.in',
    bio: 'Focused on finance and health guidance rooted in classical Jyotish.',
    city: 'Jaipur',
    state: 'Rajasthan',
    experienceYears: 8,
    languages: ['Hindi', 'English'],
    specialities: ['Finance', 'Health', 'Shani'],
    level: 'SENIOR' as const,
    status: 'ACTIVE' as const,
    rating: 4.7,
    totalCalls: 640,
    avgCallMinutes: 8.5,
    priorityScore: 74,
    isOnline: false,
    audioEnabled: true,
    chatEnabled: true,
    videoEnabled: false,
    consultationRatePerMin: 15,
    chatRatePerMin: 8,
    videoRatePerMin: 18,
    isFirstCallDone: true,
    termsAccepted: true,
  },
  {
    id: 'astro-ananya',
    expertId: 'AST-0045',
    mobile: '9000000004',
    name: 'Acharya Ananya Sharma',
    email: 'ananya@astroconnect.in',
    bio: 'Navagraha and Lal Kitab practitioner helping with career, education and family harmony.',
    city: 'New Delhi',
    state: 'Delhi',
    experienceYears: 6,
    languages: ['Hindi', 'English'],
    specialities: ['Navagraha', 'Lal Kitab', 'Education'],
    level: 'ASSOCIATE' as const,
    status: 'ACTIVE' as const,
    rating: 4.6,
    totalCalls: 310,
    avgCallMinutes: 10,
    priorityScore: 62,
    isOnline: true,
    audioEnabled: true,
    chatEnabled: true,
    videoEnabled: false,
    consultationRatePerMin: 8,
    chatRatePerMin: 5,
    videoRatePerMin: 12,
    isFirstCallDone: true,
    termsAccepted: true,
  },
];

const freeRemedies = [
  { id: 'remedy-mantra', title: 'Saturday Shani Mantra', description: 'Chant "Om Sham Shanicharaya Namah" 108 times on Saturday evening for calm and discipline.', type: 'FREE' },
  { id: 'remedy-donation', title: 'Saturday Donation', description: 'Donate sesame seeds, black cloth or food to those in need on Saturdays.', type: 'FREE' },
  { id: 'remedy-fasting', title: 'Navagraha Fasting', description: 'Observe a light fast on Saturday with sincere sankalp and meditation.', type: 'FREE' },
  { id: 'remedy-hanuman', title: 'Hanuman Chalisa', description: 'Recite Hanuman Chalisa on Saturdays for protection and steady resolve.', type: 'FREE' },
  { id: 'remedy-water', title: 'Sunrise Water Offering', description: 'Offer water to the rising Sun while facing east, with a clear intention for the day.', type: 'FREE' },
];

const kundali = {
  lagna: 'Leo',
  moonSign: 'Cancer',
  sunSign: 'Leo',
  nakshatra: 'Pushya',
  ascendant: 'Leo',
  houses: Array.from({ length: 12 }, (_, i) => ({
    house: i + 1,
    sign: ['Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces', 'Aries', 'Taurus', 'Gemini', 'Cancer'][i],
    strength: 55 + ((i * 7) % 40),
  })),
  planets: [
    { name: 'Su', house: 1 },
    { name: 'Me', house: 2 },
    { name: 'Ve', house: 3 },
    { name: 'Mo', house: 4 },
    { name: 'Ma', house: 5 },
    { name: 'Ra', house: 6 },
    { name: 'Ju', house: 7 },
    { name: 'Sa (R)', house: 10 },
    { name: 'Ke', house: 12 },
  ],
  timeUnknown: false,
  generatedAt: new Date().toISOString(),
};

const shaniDetails = { status: 'Sade Sati - 2nd phase', phase: 2, dasha: 'Saturn-Mercury', placement: '10th house', note: 'Calculated deterministically in dev; Swiss Ephemeris can replace this adapter.' };

async function main() {
  await prisma.platformSettings.upsert({ where: { id: 'default' }, update: {}, create: { id: 'default' } });

  await prisma.admin.upsert({
    where: { email: envConfig.adminSeedEmail.toLowerCase() },
    update: {},
    create: {
      email: envConfig.adminSeedEmail.toLowerCase(),
      passwordHash: hashPassword(envConfig.adminSeedPassword),
      name: 'Super Admin',
      twoFactorEnabled: true,
      totpSecret: newTotpSecret(),
    },
  });

  for (const a of astrologers) {
    await prisma.astrologer.upsert({ where: { id: a.id }, update: {}, create: { ...a } });
    const count = await prisma.astrologerAvailabilitySlot.count({ where: { astrologerId: a.id } });
    if (count === 0) {
      await prisma.astrologerAvailabilitySlot.createMany({
        data: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ astrologerId: a.id, day, startTime: '09:00', endTime: '21:00', enabled: true })),
      });
    }
  }

  for (const r of freeRemedies) {
    await prisma.remedy.upsert({ where: { id: r.id }, update: { title: r.title, description: r.description, isFree: true, active: true }, create: { ...r, isFree: true, active: true } });
  }

  const demoProfile = {
    name: 'Priya Sharma',
    email: 'priya@example.com',
    dob: '14/08/1996',
    birthTime: '06:42 AM',
    birthPlace: 'Hyderabad, Telangana, India',
    gender: 'Female',
    profileCompleted: true,
    walletBalance: 1500,
    isNewUserOffer: false,
    kundaliJson: kundali as unknown as Prisma.InputJsonValue,
    shaniDetails: shaniDetails as unknown as Prisma.InputJsonValue,
  };
  const user = await prisma.user.upsert({
    where: { mobile: '9876543210' },
    update: demoProfile,
    create: { mobile: '9876543210', ...demoProfile },
  });
  await prisma.kundaliRecord.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id, data: kundali as unknown as Prisma.InputJsonValue },
  });

  const existingConsultations = await prisma.consultation.count({ where: { userId: user.id } });
  if (existingConsultations === 0) {
    const past = await prisma.consultation.create({
      data: {
        userId: user.id,
        astrologerId: 'astro-raghav',
        mode: 'AUDIO',
        status: 'COMPLETED',
        topic: 'Career',
        requestedAt: new Date(Date.now() - 12 * 86400 * 1000),
        startedAt: new Date(Date.now() - 12 * 86400 * 1000),
        endedAt: new Date(Date.now() - 12 * 86400 * 1000 + 545000),
        durationSeconds: 545,
        baseCharge: 100,
        gstAmount: 18,
        astrologerEarning: 72,
        rating: 5,
        review: 'Calm, precise and very practical guidance.',
        isSolved: true,
        category: 'Career',
        aiSummary: 'Status: partly solved. Previous session: Job change delayed by Saturn period. Prescribed practice: Hanuman Chalisa on Saturdays. Pending booking: Pooja Shani Shanti quoted Rs 12,100; not yet booked.',
      },
    });
    await prisma.consultation.create({
      data: {
        userId: user.id,
        astrologerId: 'astro-meera',
        mode: 'CHAT',
        status: 'COMPLETED',
        topic: 'Marriage timing',
        requestedAt: new Date(Date.now() - 30 * 86400 * 1000),
        startedAt: new Date(Date.now() - 30 * 86400 * 1000),
        endedAt: new Date(Date.now() - 30 * 86400 * 1000 + 300000),
        durationSeconds: 300,
        baseCharge: 35,
        gstAmount: 6.3,
        astrologerEarning: 28,
        rating: 5,
        isSolved: true,
        category: 'Marriage',
        aiSummary: 'Discussed marriage timing and favourable windows; suggested Navagraha remedies.',
      },
    });
    await prisma.remedyQuotation.create({
      data: {
        quoteCode: 'Q-1042',
        userId: user.id,
        astrologerId: 'astro-raghav',
        consultationId: past.id,
        poojaName: 'Shani Shanti',
        amount: 12100,
        notes: 'Perform on Saturday evening with sankalp',
        status: 'SENT_WHATSAPP',
      },
    });
    await prisma.payout.create({
      data: {
        astrologerId: 'astro-raghav',
        amount: 4320,
        status: 'PAID',
        method: 'UPI',
        reference: 'PAY-20261201',
        periodFrom: new Date(Date.now() - 30 * 86400 * 1000),
        periodTo: new Date(),
        paidAt: new Date(Date.now() - 2 * 86400 * 1000),
      },
    });
    await prisma.walletLedger.create({
      data: {
        userId: user.id,
        type: 'RECHARGE',
        direction: 'CREDIT',
        baseAmount: 1500,
        gstAmount: 270,
        totalPaid: 1770,
        balanceAfter: 1500,
        idempotencyKey: 'seed-recharge-1',
        description: 'Wallet recharge Rs 1500 + GST Rs 270',
      },
    });
  }

  const userNotifCount = await prisma.notification.count({ where: { principalId: user.id, role: 'USER' } });
  if (userNotifCount === 0) {
    await prisma.notification.createMany({
      data: [
        { principalId: user.id, role: 'USER', type: 'QUOTATION', title: 'New pooja quotation Q-1042', body: 'Shani Shanti · Rs 12,100', data: { quoteCode: 'Q-1042' } },
        { principalId: user.id, role: 'USER', type: 'WALLET_UPDATED', title: 'Wallet recharged', body: 'Rs 1500 added to your wallet' },
      ],
    });
  }
  const astroNotifCount = await prisma.notification.count({ where: { principalId: 'astro-raghav', role: 'ASTROLOGER' } });
  if (astroNotifCount === 0) {
    await prisma.notification.createMany({
      data: [
        { principalId: 'astro-raghav', role: 'ASTROLOGER', type: 'PAYOUT', title: 'Payout of Rs 4,320 processed', body: 'UPI reference PAY-20261201' },
        { principalId: 'astro-raghav', role: 'ASTROLOGER', type: 'SYSTEM', title: 'Ranking updated', body: 'You are ranked #1 among active astrologers' },
      ],
    });
  }

  console.log('Seed completed: settings, admin, 4 astrologers, demo user (9876543210 / OTP 123456), free remedies, sample consultations/quotations/payouts/notifications.');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });
