
import { z } from 'zod';
import { HttpError, parseBody, parseQuery } from '../lib/http';
import { adminUserRepository } from '../repositories/adminUser.repository';

const userIdSchema = z.string().uuid();
const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
const videoAccessSchema = z.object({ enabled: z.boolean() });
const userStatusSchema = z.object({ status: z.enum(['ACTIVE', 'BLOCKED']) });
const walletCreditSchema = z.object({
  amount: z.coerce.number().finite().positive(),
  reason: z.string().trim().min(1).max(200),
  idempotencyKey: z.string().trim().min(8).max(128),
});

function validateUserId(id: string) {
  return parseBody(userIdSchema, id);
}

function pageResult(items: unknown[], total: number, page: { page: number; limit: number }) {
  return {
    items,
    pagination: {
      page: page.page,
      limit: page.limit,
      total,
      totalPages: Math.ceil(total / page.limit),
    },
  };
}

export const adminUserService = {

  // POST - Create a new user
  async createUser(data: {
    name: string;
    mobile: string;
    city?: string;
  }) {

    if (!data.name || !data.name.trim()) {
      throw new Error('User name is required');
    }

    if (!data.mobile || !data.mobile.trim()) {
      throw new Error('Mobile number is required');
    }

    const existingUser = await adminUserRepository.getUserByMobile(
      data.mobile.trim()
    );

    if (existingUser) {
      throw new Error('User with this mobile number already exists');
    }

    return adminUserRepository.createUser({
      name: data.name.trim(),
      mobile: data.mobile.trim(),
      city: data.city?.trim(),
    });
  },

  // PUT - Update existing user profile
  async updateUser(
    id: string,
    data: {
      name?: string;
      mobile?: string;
      city?: string;
    }
  ) {

    if (!id) {
      throw new Error('User ID is required');
    }

    // Check whether user exists
    const existingUser = await adminUserRepository.getUserById(id);

    if (!existingUser) {
      throw new Error('User not found');
    }

    // Check whether at least one field is provided
    if (
      data.name === undefined &&
      data.mobile === undefined &&
      data.city === undefined
    ) {
      throw new Error('Please provide at least one field to update');
    }

    // Validate name
    if (data.name !== undefined && !data.name.trim()) {
      throw new Error('Name cannot be empty');
    }

    // Validate mobile
    if (data.mobile !== undefined && !data.mobile.trim()) {
      throw new Error('Mobile number cannot be empty');
    }

    // Check duplicate mobile number
    if (
      data.mobile !== undefined &&
      data.mobile.trim() !== existingUser.mobile
    ) {
      const mobileUser = await adminUserRepository.getUserByMobile(
        data.mobile.trim()
      );

      if (mobileUser) {
        throw new Error('Mobile number already belongs to another user');
      }
    }

    // Update only the fields provided
    const updateData: {
      name?: string;
      mobile?: string;
      city?: string;
    } = {};

    if (data.name !== undefined) {
      updateData.name = data.name.trim();
    }

    if (data.mobile !== undefined) {
      updateData.mobile = data.mobile.trim();
    }

    if (data.city !== undefined) {
      updateData.city = data.city.trim();
    }

    return adminUserRepository.updateUser(id, updateData);
  },

  // GET - Users based on selected filter
  async getUsersByFilter(filter: string) {
    const allowedFilters = [
      'all',
      'new',
      'active',
      'blocked',
      'special',
      'low-balance',
    ];

    if (!allowedFilters.includes(filter)) {
      throw new Error('Invalid user filter');
    }

    const users = await adminUserRepository.getUsersByFilter(filter);

    return users.map(({ _count, ...user }) => ({
      ...user,
      totalCalls: _count.consultations,
    }));
  },

  // GET - Low balance users
  async getLowBalanceUsers() {
    return adminUserRepository.getLowBalanceUsers();
  },

  // GET - All users with search and filters
  async getAllUsers(search?: string, filter?: string) {
    const users = await adminUserRepository.getAllUsers(
      search,
      filter
    );

    return users.map((user) => ({
      id: user.id,
      name: user.name,
      mobile: user.mobile,
      city: user.city,
      walletBalance: user.walletBalance,
      status: user.status,
      isSpecialVideo: user.isSpecialVideo,
      createdAt: user.createdAt,
      totalCalls: user._count.consultations,
    }));
  },

  // GET - Individual user details
  async getUserById(id: string) {
    const user = await adminUserRepository.getUserOverview(validateUserId(id));
    if (!user) {
      throw new HttpError(404, 'User not found');
    }
    return user;
  },

  async getUserConsultations(id: string, rawQuery: unknown) {
    const userId = validateUserId(id);
    const page = parseQuery(pageQuerySchema, rawQuery);
    if (!(await adminUserRepository.getUserById(userId))) throw new HttpError(404, 'User not found');
    const { items, total } = await adminUserRepository.getUserConsultations(userId, page);
    return pageResult(items, total, page);
  },

  async getUserTransactions(id: string, rawQuery: unknown) {
    const userId = validateUserId(id);
    const page = parseQuery(pageQuerySchema, rawQuery);
    if (!(await adminUserRepository.getUserById(userId))) throw new HttpError(404, 'User not found');
    const { items, total } = await adminUserRepository.getUserTransactions(userId, page);
    return pageResult(items, total, page);
  },

  async getUserSummaries(id: string, rawQuery: unknown, adminId: string, adminName: string) {
    const userId = validateUserId(id);
    const page = parseQuery(pageQuerySchema, rawQuery);
    if (!(await adminUserRepository.getUserById(userId))) throw new HttpError(404, 'User not found');
    const { items, total } = await adminUserRepository.getUserSummaries(userId, page);
    const audit = await adminUserRepository.recordSummaryAccess({
      adminId,
      userId,
      summaryCount: items.length,
    });
    return {
      ...pageResult(items, total, page),
      auditAccess: {
        adminId: audit.actorId,
        adminName,
        loggedAt: audit.createdAt,
      },
    };
  },

  async updateVideoAccess(id: string, adminId: string, rawBody: unknown) {
    const userId = validateUserId(id);
    const input = parseBody(videoAccessSchema, rawBody);
    return adminUserRepository.updateVideoAccess({ userId, adminId, enabled: input.enabled });
  },

  async updateUserStatus(id: string, adminId: string, rawBody: unknown) {
    const userId = validateUserId(id);
    const input = parseBody(userStatusSchema, rawBody);
    return adminUserRepository.updateUserStatus({ userId, adminId, status: input.status });
  },

  async addWalletCredit(id: string, adminId: string, rawBody: unknown) {
    const userId = validateUserId(id);
    const input = parseBody(walletCreditSchema, rawBody);
    const cents = Math.round(input.amount * 100);
    if (!Number.isSafeInteger(cents) || cents < 1) {
      throw new HttpError(400, 'Amount must be at least 0.01 and within wallet precision');
    }
    const amount = cents / 100;
    return adminUserRepository.addWalletCredit({
      userId,
      adminId,
      amount,
      reason: input.reason,
      idempotencyKey: input.idempotencyKey,
    });
  },

};
