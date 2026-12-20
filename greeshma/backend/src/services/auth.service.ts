import jwt from 'jsonwebtoken';
import { envConfig } from '../config/env.config';
import { authRepository } from '../repositories/auth.repository';

type Role = 'USER' | 'ASTROLOGER' | 'ADMIN';
const DEV_OTP = '123456';

function normalizeMobile(mobile: string) {
  return String(mobile || '').replace(/\D/g, '').slice(-10);
}

function validateMobile(mobile: string) {
  const normalized = normalizeMobile(mobile);
  if (normalized.length !== 10) throw new Error('Enter a valid 10-digit mobile number');
  return normalized;
}

function validateOtp(otp: string) {
  if (String(otp || '') !== DEV_OTP) throw new Error('Invalid OTP (use 123456 in dev)');
}

function validateRole(role: string): asserts role is 'USER' | 'ASTROLOGER' {
  if (role !== 'USER' && role !== 'ASTROLOGER') throw new Error('Role must be USER or ASTROLOGER');
}

function signToken(id: string, role: Role) {
  return jwt.sign({ id, role }, envConfig.jwtSecret, {
    expiresIn: envConfig.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export const authService = {
  async sendOtp(mobile: string, role: string = 'USER') {
    validateRole(role);
    const normalized = validateMobile(mobile);
    return { message: `OTP sent successfully (dev OTP: ${DEV_OTP})`, mobile: normalized, role };
  },

  async signup(input: any) {
    const { mobile, otp, role } = input;
    validateRole(role);
    const normalized = validateMobile(mobile);
    validateOtp(otp);

    if (role === 'ASTROLOGER') {
      const existingAstro = await authRepository.findAstrologerByMobile(normalized);
      if (existingAstro) throw new Error(`Astrologer application already submitted. Status: ${existingAstro.status}`);
      const existingUser = await authRepository.findUserByMobile(normalized);
      if (existingUser) throw new Error('Mobile registered as USER. Login as USER or use another number.');
      if (!input.name) throw new Error('Full name is required for astrologer application');
      if (input.termsAccepted !== true) throw new Error('Accept terms and call-recording consent to apply');

      const astro = await authRepository.createAstrologerApplication({
        mobile: normalized,
        name: input.name,
        email: input.email || null,
        experienceYears: Number(input.experienceYears || 1),
        languages: input.languages || ['English', 'Hindi'],
        specialities: input.specialities || ['Vedic'],
        certificates: input.certificates || [],
        termsAccepted: true,
      });
      return {
        token: signToken(astro.id, 'ASTROLOGER'),
        role: 'ASTROLOGER',
        profile: astro,
        message: 'Application submitted. Wait for admin approval.',
      };
    }

    const existingUser = await authRepository.findUserByMobile(normalized);
    if (existingUser) throw new Error('Mobile already registered. Please login.');
    const existingAstro = await authRepository.findAstrologerByMobile(normalized);
    if (existingAstro) throw new Error('Mobile registered as ASTROLOGER. Login as ASTROLOGER or use another number.');

    const user = await authRepository.createUser(normalized, {
      name: input.name,
      dob: input.dob,
      birthTime: input.birthTime,
      birthPlace: input.birthPlace,
      gender: input.gender,
    });
    return { token: signToken(user.id, 'USER'), role: 'USER', profile: user, message: 'Signup successful.' };
  },

  async login(mobile: string, otp: string, role: string = 'USER') {
    validateRole(role);
    const normalized = validateMobile(mobile);
    validateOtp(otp);

    if (role === 'ASTROLOGER') {
      const astro = await authRepository.findAstrologerByMobile(normalized);
      if (!astro) throw new Error('Astrologer application not found. Apply as astrologer first.');
      if (astro.status !== 'ACTIVE') throw new Error(`Pending verification. Application status: ${astro.status}`);
      return { token: signToken(astro.id, 'ASTROLOGER'), role: 'ASTROLOGER', profile: astro };
    }

    const user = await authRepository.findUserByMobile(normalized);
    if (!user) throw new Error('User not registered. Signup first.');
    return { token: signToken(user.id, 'USER'), role: 'USER', profile: user };
  },

  verifyOtp: async (mobile: string, otp: string, role: string = 'USER') => authService.login(mobile, otp, role),

  async adminLogin(email: string, password: string, twoFactorCode: string) {
    if (!email || !password || twoFactorCode !== '123456') {
      throw new Error('Invalid credentials or 2FA code (use 123456)');
    }
    let admin = await authRepository.findAdminByEmail(email);
    if (!admin) admin = await authRepository.createAdmin(email);
    return { token: signToken(admin.id, 'ADMIN'), role: 'ADMIN', profile: admin };
  },
};
