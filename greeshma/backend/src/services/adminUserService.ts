
import { adminUserRepository } from '../repositories/adminUser.repository';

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
    if (!id) {
      throw new Error('User ID is required');
    }

    const user = await adminUserRepository.getUserById(id);

    if (!user) {
      throw new Error('User not found');
    }

    return user;
  },

};
