import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().default(5000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  JWT_SECRET: z.string().min(1).default('dev-access-secret-change-me-0123456789'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  JWT_REFRESH_SECRET: z.string().min(1).default('dev-refresh-secret-change-me-0123456789'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('30d'),
  REALTIME_TICKET_SECRET: z.string().min(1).default('dev-realtime-secret-change-me-0123456789'),
  REALTIME_TICKET_TTL_SECONDS: z.coerce.number().default(60),
  BILLING_TICK_SECONDS: z.coerce.number().default(60),
  CLIENT_ORIGIN: z.string().default('*'),
  APP_URL: z.string().default('http://localhost:5000'),
  WEB_URL: z.string().default('http://localhost:3000'),
  MOBILE_DEEP_LINK: z.string().default('astroconnect://'),
  OTP_PROVIDER: z.enum(['mock', 'msg91', 'twilio']).default('mock'),
  OTP_API_KEY: z.string().default(''),
  OTP_API_URL: z.string().default(''),
  OTP_SENDER_ID: z.string().default('ASTRO'),
  OTP_TEMPLATE_ID: z.string().default(''),
  TWILIO_ACCOUNT_SID: z.string().default(''),
  TWILIO_AUTH_TOKEN: z.string().default(''),
  TWILIO_FROM_NUMBER: z.string().default(''),
  TWILIO_API_URL: z.string().default('https://api.twilio.com/2010-04-01/Accounts'),
  OTP_EXPIRES_IN_SECONDS: z.coerce.number().default(300),
  OTP_RESEND_AFTER_SECONDS: z.coerce.number().default(30),
  OTP_MAX_ATTEMPTS: z.coerce.number().default(5),
  OTP_DEV_CODE: z.string().regex(/^\d{4,8}$/).default('123456'),
  PAYMENT_PROVIDER: z.enum(['mock', 'razorpay', 'cashfree']).default('mock'),
  RAZORPAY_KEY_ID: z.string().default(''),
  RAZORPAY_KEY_SECRET: z.string().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().default(''),
  CALL_PROVIDER: z.enum(['mock', 'agora']).default('mock'),
  AGORA_APP_ID: z.string().default(''),
  AGORA_APP_CERTIFICATE: z.string().default(''),
  ASTROLOGY_PROVIDER: z.enum(['mock', 'astrologyapi']).default('mock'),
  ASTROLOGY_API_USER_ID: z.string().default(''),
  ASTROLOGY_API_KEY: z.string().default(''),
  ASTROLOGY_API_URL: z.string().default('https://json.astrologyapi.com/v1'),
  LOCATION_PROVIDER: z.enum(['mock', 'google']).default('mock'),
  GOOGLE_MAPS_API_KEY: z.string().default(''),
  WHATSAPP_PROVIDER: z.enum(['mock', 'cloud']).default('mock'),
  WHATSAPP_TOKEN: z.string().default(''),
  WHATSAPP_PHONE_ID: z.string().default(''),
  WHATSAPP_API_VERSION: z.string().default('v19.0'),
  WHATSAPP_TEMPLATE_NAME: z.string().optional(),
  WHATSAPP_TEMPLATE_LANGUAGE: z.string().default('en'),
  AI_PROVIDER: z.enum(['mock', 'openai']).default('mock'),
  AI_API_KEY: z.string().default(''),
  AI_API_URL: z.string().default('https://api.openai.com/v1'),
  AI_MODEL: z.string().default('gpt-4o-mini'),
  PAYOUT_PROVIDER: z.enum(['mock', 'razorpayx']).default('mock'),
  RAZORPAYX_KEY_ID: z.string().default(''),
  RAZORPAYX_KEY_SECRET: z.string().default(''),
  RAZORPAYX_ACCOUNT_NUMBER: z.string().default(''),
  SUPPORT_EMAIL: z.string().default('support@astroconnect.in'),
  SUPPORT_PHONE: z.string().default('+91 80000 00000'),
  SUPPORT_RESPONSE_SLA_HOURS: z.coerce.number().default(24),
  SUPPORT_FAQ_URL: z.string().default('https://astroconnect.in/faq'),
  ADMIN_SEED_EMAIL: z.string().default('admin@astroconnect.in'),
  ADMIN_SEED_PASSWORD: z.string().default('ChangeMe123!'),
  ADMIN_2FA_CODE: z.string().default('123456'),
  GST_PERCENT: z.coerce.number().default(18),
  STORAGE_PROVIDER: z.enum(['local', 's3', 'cloudinary']).default('local'),
  AWS_ACCESS_KEY_ID: z.string().default(''),
  AWS_SECRET_ACCESS_KEY: z.string().default(''),
  AWS_REGION: z.string().default('ap-south-1'),
  AWS_S3_BUCKET: z.string().default(''),
  CLOUDINARY_URL: z.string().default(''),
  PUSH_PROVIDER: z.enum(['mock', 'expo', 'fcm']).default('mock'),
  EXPO_ACCESS_TOKEN: z.string().default(''),
  FCM_SERVER_KEY: z.string().default(''),
  DIVINE_API_KEY: z.string().default(''),
  DIVINE_ACCESS_TOKEN: z.string().default(''),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.issues);
  process.exit(1);
}

const e = parsed.data;

if (e.NODE_ENV === 'production') {
  const missing: string[] = [];
  if (!e.DATABASE_URL) missing.push('DATABASE_URL');
  if (e.JWT_SECRET.length < 32 || e.JWT_SECRET.startsWith('dev-')) missing.push('JWT_SECRET');
  if (e.JWT_REFRESH_SECRET.length < 32 || e.JWT_REFRESH_SECRET.startsWith('dev-')) missing.push('JWT_REFRESH_SECRET');
  if (e.REALTIME_TICKET_SECRET.length < 32 || e.REALTIME_TICKET_SECRET.startsWith('dev-')) missing.push('REALTIME_TICKET_SECRET');
  if (e.CLIENT_ORIGIN === '*') missing.push('CLIENT_ORIGIN');
  if (e.OTP_PROVIDER === 'msg91' && !e.OTP_API_KEY) missing.push('OTP_API_KEY');
  if (e.OTP_PROVIDER === 'twilio') {
    if (!e.TWILIO_ACCOUNT_SID) missing.push('TWILIO_ACCOUNT_SID');
    if (!e.TWILIO_AUTH_TOKEN) missing.push('TWILIO_AUTH_TOKEN');
    if (!e.TWILIO_FROM_NUMBER) missing.push('TWILIO_FROM_NUMBER');
  }
  if (e.PAYMENT_PROVIDER !== 'mock') {
    if (!e.RAZORPAY_KEY_ID) missing.push('RAZORPAY_KEY_ID');
    if (!e.RAZORPAY_KEY_SECRET) missing.push('RAZORPAY_KEY_SECRET');
    if (!e.RAZORPAY_WEBHOOK_SECRET) missing.push('RAZORPAY_WEBHOOK_SECRET');
  }
  if (e.CALL_PROVIDER === 'agora' && (!e.AGORA_APP_ID || !e.AGORA_APP_CERTIFICATE)) {
    missing.push('AGORA_APP_ID', 'AGORA_APP_CERTIFICATE');
  }
  if (e.ASTROLOGY_PROVIDER === 'astrologyapi' && (!e.ASTROLOGY_API_USER_ID || !e.ASTROLOGY_API_KEY)) {
    missing.push('ASTROLOGY_API_USER_ID', 'ASTROLOGY_API_KEY');
  }
  if (e.LOCATION_PROVIDER === 'google' && !e.GOOGLE_MAPS_API_KEY) {
    missing.push('GOOGLE_MAPS_API_KEY');
  }
  if (e.WHATSAPP_PROVIDER !== 'mock') {
    if (!e.WHATSAPP_TOKEN) missing.push('WHATSAPP_TOKEN');
    if (!e.WHATSAPP_PHONE_ID) missing.push('WHATSAPP_PHONE_ID');
  }
  if (e.AI_PROVIDER === 'openai' && !e.AI_API_KEY) missing.push('AI_API_KEY');
  if (e.PAYOUT_PROVIDER === 'razorpayx') {
    if (!e.RAZORPAYX_KEY_ID) missing.push('RAZORPAYX_KEY_ID');
    if (!e.RAZORPAYX_KEY_SECRET) missing.push('RAZORPAYX_KEY_SECRET');
    if (!e.RAZORPAYX_ACCOUNT_NUMBER) missing.push('RAZORPAYX_ACCOUNT_NUMBER');
  }
  if (missing.length > 0) {
    console.error('Production configuration is incomplete:', missing.join(', '));
    process.exit(1);
  }
}

export const envConfig = {
  port: e.PORT,
  databaseUrl: e.DATABASE_URL,
  nodeEnv: e.NODE_ENV,
  jwtSecret: e.JWT_SECRET,
  jwtExpiresIn: e.JWT_EXPIRES_IN,
  jwtRefreshSecret: e.JWT_REFRESH_SECRET,
  jwtRefreshExpiresIn: e.JWT_REFRESH_EXPIRES_IN,
  realtimeTicketSecret: e.REALTIME_TICKET_SECRET,
  realtimeTicketTtlSeconds: e.REALTIME_TICKET_TTL_SECONDS,
  billingTickSeconds: e.BILLING_TICK_SECONDS,
  clientOrigin: e.CLIENT_ORIGIN,
  appUrl: e.APP_URL,
  webUrl: e.WEB_URL,
  mobileDeepLink: e.MOBILE_DEEP_LINK,
  otpProvider: e.OTP_PROVIDER,
  otpApiKey: e.OTP_API_KEY,
  otpApiUrl: e.OTP_API_URL,
  otpSenderId: e.OTP_SENDER_ID,
  otpTemplateId: e.OTP_TEMPLATE_ID,
  twilioAccountSid: e.TWILIO_ACCOUNT_SID,
  twilioAuthToken: e.TWILIO_AUTH_TOKEN,
  twilioFromNumber: e.TWILIO_FROM_NUMBER,
  twilioApiUrl: e.TWILIO_API_URL,
  otpExpiresInSeconds: e.OTP_EXPIRES_IN_SECONDS,
  otpResendAfterSeconds: e.OTP_RESEND_AFTER_SECONDS,
  otpMaxAttempts: e.OTP_MAX_ATTEMPTS,
  otpDevCode: e.OTP_DEV_CODE,
  paymentProvider: e.PAYMENT_PROVIDER,
  razorpayKeyId: e.RAZORPAY_KEY_ID,
  razorpayKeySecret: e.RAZORPAY_KEY_SECRET,
  razorpayWebhookSecret: e.RAZORPAY_WEBHOOK_SECRET,
  callProvider: e.CALL_PROVIDER,
  agoraAppId: e.AGORA_APP_ID,
  agoraAppCertificate: e.AGORA_APP_CERTIFICATE,
  astrologyProvider: e.ASTROLOGY_PROVIDER,
  astrologyApiUserId: e.ASTROLOGY_API_USER_ID,
  astrologyApiKey: e.ASTROLOGY_API_KEY,
  astrologyApiUrl: e.ASTROLOGY_API_URL,
  locationProvider: e.LOCATION_PROVIDER,
  googleMapsApiKey: e.GOOGLE_MAPS_API_KEY,
  whatsappProvider: e.WHATSAPP_PROVIDER,
  whatsappToken: e.WHATSAPP_TOKEN,
  whatsappPhoneId: e.WHATSAPP_PHONE_ID,
  whatsappApiVersion: e.WHATSAPP_API_VERSION,
  whatsappTemplateName: e.WHATSAPP_TEMPLATE_NAME,
  whatsappTemplateLanguage: e.WHATSAPP_TEMPLATE_LANGUAGE,
  aiProvider: e.AI_PROVIDER,
  aiApiKey: e.AI_API_KEY,
  aiApiUrl: e.AI_API_URL,
  aiModel: e.AI_MODEL,
  payoutProvider: e.PAYOUT_PROVIDER,
  razorpayXKeyId: e.RAZORPAYX_KEY_ID,
  razorpayXKeySecret: e.RAZORPAYX_KEY_SECRET,
  razorpayXAccountNumber: e.RAZORPAYX_ACCOUNT_NUMBER,
  supportEmail: e.SUPPORT_EMAIL,
  supportPhone: e.SUPPORT_PHONE,
  supportResponseSlaHours: e.SUPPORT_RESPONSE_SLA_HOURS,
  supportFaqUrl: e.SUPPORT_FAQ_URL,
  adminSeedEmail: e.ADMIN_SEED_EMAIL,
  adminSeedPassword: e.ADMIN_SEED_PASSWORD,
  admin2faCode: e.ADMIN_2FA_CODE,
  gstPercent: e.GST_PERCENT,
  storageProvider: e.STORAGE_PROVIDER,
  awsAccessKeyId: e.AWS_ACCESS_KEY_ID,
  awsSecretAccessKey: e.AWS_SECRET_ACCESS_KEY,
  awsRegion: e.AWS_REGION,
  awsS3Bucket: e.AWS_S3_BUCKET,
  cloudinaryUrl: e.CLOUDINARY_URL,
  pushProvider: e.PUSH_PROVIDER,
  expoAccessToken: e.EXPO_ACCESS_TOKEN,
  fcmServerKey: e.FCM_SERVER_KEY,
  divineApiKey: e.DIVINE_API_KEY,
  divineAccessToken: e.DIVINE_ACCESS_TOKEN,
  isDev: e.NODE_ENV !== 'production',
};

export type EnvConfig = typeof envConfig;