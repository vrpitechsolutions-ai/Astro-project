import { prisma } from '../config/database.config';

export const authRepository = {
  findUserByMobile: (mobile: string) => prisma.user.findUnique({ where: { mobile } }),
  createUser: (mobile: string, profile: any = {}) =>
    prisma.user.create({ data: { mobile, ...profile } }),
  findAstrologerByMobile: (mobile: string) => prisma.astrologer.findUnique({ where: { mobile } }),
  createAstrologerApplication: (data: any) =>
    prisma.astrologer.create({ data }),
  findAdminByEmail: (email: string) => prisma.admin.findUnique({ where: { email } }),
  createAdmin: (email: string) =>
    prisma.admin.create({ data: { email, passwordHash: 'hashed_dev', name: 'Super Admin' } }),
};
