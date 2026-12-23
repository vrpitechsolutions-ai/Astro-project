import { adminQuotationRepository } from '../repositories/admin-quotation.repository';

export const adminQuotationService = {
  async getQuotations(status: string, page: number, limit: number) {
    const where =
      status && status !== 'ALL'
        ? { status: status as any }
        : {};

    const skip = (page - 1) * limit;

    const [quotations, total] = await Promise.all([
      adminQuotationRepository.findAll(where, skip, limit),
      adminQuotationRepository.count(where),
    ]);

    return {
      quotations,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  },
  async updateQuotationStatus(id: string, status: string) {
    return adminQuotationRepository.updateStatus(id, status);
  },
};