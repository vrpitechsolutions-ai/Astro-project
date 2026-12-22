
import { Prisma, UserStatus } from '@prisma/client';
import { prisma } from '../config/database.config';

export const adminUserRepository = {

  // POST - Check whether user already exists
  getUserByMobile: (mobile: string) =>
    prisma.user.findUnique({
      where: {
        mobile,
      },
      select: {
        id: true,
        mobile: true,
      },
    }),

  // POST - Create a new user
  createUser: (data: {
    name: string;
    mobile: string;
    city?: string;
  }) =>
    prisma.user.create({
      data: {
        name: data.name,
        mobile: data.mobile,
        city: data.city,
        status: UserStatus.ACTIVE,
      },
      select: {
        id: true,
        name: true,
        mobile: true,
        city: true,
        status: true,
        walletBalance: true,
        isSpecialVideo: true,
        createdAt: true,
      },
    }),

  // PUT - Update existing user profile
  updateUser: (
    id: string,
    data: Prisma.UserUpdateInput
  ) =>
    prisma.user.update({
      where: {
        id,
      },
      data,
      select: {
        id: true,
        name: true,
        mobile: true,
        city: true,
        status: true,
        walletBalance: true,
        isSpecialVideo: true,
        createdAt: true,
        updatedAt: true,
      },
    }),

  // GET - Users based on selected filter
  getUsersByFilter: (filter: string) => {

    const where: Prisma.UserWhereInput = {};

    switch (filter) {

      case 'all':
        break;

      case 'new': {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        where.createdAt = {
          gte: sevenDaysAgo,
        };
        break;
      }

      case 'active':
        where.status = UserStatus.ACTIVE;
        break;

      case 'blocked':
        where.status = UserStatus.BLOCKED;
        break;

      case 'special':
        where.isSpecialVideo = true;
        break;

      case 'low-balance':
        where.walletBalance = {
          lte: 100,
        };
        where.status = UserStatus.ACTIVE;
        break;

      default:
        throw new Error('Invalid user filter');
    }

    return prisma.user.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        name: true,
        mobile: true,
        city: true,
        status: true,
        walletBalance: true,
        isNewUserOffer: true,
        isSpecialVideo: true,
        createdAt: true,
        _count: {
          select: {
            consultations: true,
          },
        },
      },
    });
  },

  // GET - Low balance users
  getLowBalanceUsers: () =>
    prisma.user.findMany({
      where: {
        walletBalance: {
          lte: 100,
        },
        status: UserStatus.ACTIVE,
      },
      orderBy: {
        walletBalance: 'asc',
      },
    }),

  // GET - All users with search and optional filters
  getAllUsers: (search?: string, filter?: string) => {

    const where: Prisma.UserWhereInput = {};

    if (search) {
      where.OR = [
        {
          name: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          mobile: {
            contains: search,
          },
        },
        {
          city: {
            contains: search,
            mode: 'insensitive',
          },
        },
      ];
    }

    if (filter?.toUpperCase() === 'NEW') {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      where.createdAt = {
        gte: sevenDaysAgo,
      };
    }

    if (filter?.toUpperCase() === 'ACTIVE') {
      where.status = UserStatus.ACTIVE;
    }

    if (filter?.toUpperCase() === 'BLOCKED') {
      where.status = UserStatus.BLOCKED;
    }

    if (filter?.toUpperCase() === 'SPECIAL') {
      where.isSpecialVideo = true;
    }

    if (filter?.toUpperCase() === 'LOW_BALANCE') {
      where.walletBalance = {
        lte: 100,
      };
      where.status = UserStatus.ACTIVE;
    }

    return prisma.user.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        name: true,
        mobile: true,
        city: true,
        walletBalance: true,
        status: true,
        isSpecialVideo: true,
        createdAt: true,
        _count: {
          select: {
            consultations: true,
          },
        },
      },
    });
  },

  // GET - Individual user details
  getUserById: (id: string) =>
    prisma.user.findUnique({
      where: {
        id,
      },
      include: {
        consultations: true,
        ledgerEntries: true,
      },
    }),

};
