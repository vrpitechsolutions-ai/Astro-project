
import { Request, Response } from 'express';
import { asyncRoute } from '../lib/http';
import { adminUserService } from '../services/adminUserService';

export const adminUserController = {

  // POST - Create a new user
  createUser: async (req: Request, res: Response) => {
    try {
      const { name, mobile, city } = req.body;

      if (!name || !mobile) {
        return res.status(400).json({
          success: false,
          message: 'Name and mobile number are required',
        });
      }

      const user = await adminUserService.createUser({
        name,
        mobile,
        city,
      });

      return res.status(201).json({
        success: true,
        message: 'User created successfully',
        data: user,
      });

    } catch (error: any) {
      console.error('Create user error:', error);

      if (
        error.message ===
        'User with this mobile number already exists'
      ) {
        return res.status(409).json({
          success: false,
          message: error.message,
        });
      }

      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to create user',
      });
    }
  },

  // PUT - Update an existing user profile
  updateUser: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { name, mobile, city } = req.body;

      const user = await adminUserService.updateUser(id, {
        name,
        mobile,
        city,
      });

      return res.status(200).json({
        success: true,
        message: 'User profile updated successfully',
        data: user,
      });

    } catch (error: any) {
      console.error('Update user error:', error);

      if (error.message === 'User not found') {
        return res.status(404).json({
          success: false,
          message: error.message,
        });
      }

      if (
        error.message === 'Mobile number already belongs to another user'
      ) {
        return res.status(409).json({
          success: false,
          message: error.message,
        });
      }

      if (
        error.message === 'Name cannot be empty' ||
        error.message === 'Mobile number cannot be empty' ||
        error.message === 'Please provide at least one field to update'
      ) {
        return res.status(400).json({
          success: false,
          message: error.message,
        });
      }

      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to update user',
      });
    }
  },

  // GET - Users using filters
  getFilteredUsers: async (req: Request, res: Response) => {
    const requestedFilter = req.query.filter;

    const filter =
      typeof requestedFilter === 'string'
        ? requestedFilter.toLowerCase()
        : 'all';

    const allowedFilters = [
      'all',
      'new',
      'active',
      'blocked',
      'special',
      'low-balance',
    ];

    if (!allowedFilters.includes(filter)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user filter',
      });
    }

    try {
      const users = await adminUserService.getUsersByFilter(filter);

      return res.status(200).json({
        success: true,
        message: 'Users fetched successfully',
        data: users,
      });

    } catch (error) {
      console.error('Get filtered users error:', error);

      return res.status(500).json({
        success: false,
        message: 'Failed to fetch users',
      });
    }
  },

  // GET - Low balance users
  getLowBalanceUsers: async (_req: Request, res: Response) => {
    try {
      const users = await adminUserService.getLowBalanceUsers();

      return res.status(200).json({
        success: true,
        message: 'Low balance users fetched successfully',
        data: users,
      });

    } catch (error) {
      console.error('Get low balance users error:', error);

      return res.status(500).json({
        success: false,
        message: 'Failed to fetch low balance users',
      });
    }
  },

  // GET - All users with optional search and filter
  getAllUsers: async (req: Request, res: Response) => {
    try {
      const search =
        typeof req.query.search === 'string'
          ? req.query.search
          : undefined;

      const filter =
        typeof req.query.filter === 'string'
          ? req.query.filter
          : undefined;

      const users = await adminUserService.getAllUsers(
        search,
        filter
      );

      return res.status(200).json({
        success: true,
        message: 'Users fetched successfully',
        data: users,
      });

    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err.message,
      });
    }
  },

  // GET - Individual user details
  getUserById: asyncRoute(async (req: Request, res: Response) => {
    const user = await adminUserService.getUserById(req.params.id);
    res.status(200).json({
      success: true,
      message: 'User details fetched successfully',
      data: user,
    });
  }),

  getUserConsultations: asyncRoute(async (req: Request, res: Response) => {
    const result = await adminUserService.getUserConsultations(req.params.id, req.query);
    res.status(200).json({
      success: true,
      message: 'User consultations fetched successfully',
      data: result.items,
      pagination: result.pagination,
    });
  }),

  getUserTransactions: asyncRoute(async (req: Request, res: Response) => {
    const result = await adminUserService.getUserTransactions(req.params.id, req.query);
    res.status(200).json({
      success: true,
      message: 'User transactions fetched successfully',
      data: result.items,
      pagination: result.pagination,
    });
  }),

  getUserSummaries: asyncRoute(async (req: Request, res: Response) => {
    const result = await adminUserService.getUserSummaries(
      req.params.id,
      req.query,
      req.user!.id,
      req.principal?.name || 'Admin',
    );
    res.status(200).json({
      success: true,
      message: 'User consultation summaries fetched successfully',
      data: result.items,
      pagination: result.pagination,
      auditAccess: result.auditAccess,
    });
  }),

  updateVideoAccess: asyncRoute(async (req: Request, res: Response) => {
    const user = await adminUserService.updateVideoAccess(req.params.id, req.user!.id, req.body);
    res.status(200).json({
      success: true,
      message: 'User video access updated successfully',
      data: user,
    });
  }),

  updateUserStatus: asyncRoute(async (req: Request, res: Response) => {
    const user = await adminUserService.updateUserStatus(req.params.id, req.user!.id, req.body);
    res.status(200).json({
      success: true,
      message: `User status updated to ${user.status}`,
      data: user,
    });
  }),

  addWalletCredit: asyncRoute(async (req: Request, res: Response) => {
    const result = await adminUserService.addWalletCredit(req.params.id, req.user!.id, req.body);
    res.status(200).json({
      success: true,
      message: result.replayed ? 'Wallet credit request already applied' : 'Wallet credit added successfully',
      replayed: result.replayed,
      data: result,
    });
  }),

};
