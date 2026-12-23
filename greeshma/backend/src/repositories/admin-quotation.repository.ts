import { prisma } from '../config/database.config';

export const adminQuotationRepository = {
  findAll: (where: any, skip: number, take: number) =>
    prisma.remedyQuotation.findMany({
      where,
      skip,
      take,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            mobile: true,
          },
        },
        astrologer: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    }),

  count: (where: any) =>
    prisma.remedyQuotation.count({ where }),
  updateStatus: (id: string, status: any) =>
    prisma.remedyQuotation.update({
      where: { id },
      data: { status },
    }),
};