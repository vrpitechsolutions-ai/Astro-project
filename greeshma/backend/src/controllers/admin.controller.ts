import {
  AstrologerStatus,
  AstrologerLevel,
  DocumentStatus,
  LedgerDirection,
  PayoutStatus,
  UserStatus,
} from '@prisma/client';
import { Request, Response } from 'express';
import { adminService, LiveFilter } from '../services/admin.service';

const VALID_FILTERS: LiveFilter[] = ['ALL', 'AUDIO', 'CHAT', 'VIDEO', 'FLAGGED'];

export const adminController = {
  getDashboard: async (_req: Request, res: Response) => {
    try {
      const data = await adminService.getDashboard();
      return res.json(data);
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Failed to load dashboard' });
    }
  },

  getLiveMonitor: async (req: Request, res: Response) => {
    try {
      const rawFilter = String(req.query.filter || 'ALL').toUpperCase() as LiveFilter;
      const filter: LiveFilter = VALID_FILTERS.includes(rawFilter) ? rawFilter : 'ALL';
      const data = await adminService.getLiveMonitor(filter);
      return res.json(data);
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Failed to load live monitor' });
    }
  },

  getLiveCallDetails: async (req: Request, res: Response) => {
    try {
      const data = await adminService.getLiveCallDetails(req.params.id);
      return res.json(data);
    } catch (err: any) {
      const status = err.message === 'Consultation not found' ? 404 : 500;
      return res.status(status).json({ error: err.message || 'Failed to load call details' });
    }
  },

  forceEndLiveCall: async (req: Request, res: Response) => {
    try {
      const result = await adminService.forceEndLiveCall(req.params.id, req.user?.id);
      return res.json(result);
    } catch (err: any) {
      const status = err.message === 'Consultation not found' ? 404 : 400;
      return res.status(status).json({ error: err.message || 'Failed to end consultation' });
    }
  },

  listAstrologers: async (req: Request, res: Response) => {
  try {
    const status = req.query.status
      ? String(req.query.status).toUpperCase()
      : undefined;

    const level = req.query.level
      ? String(req.query.level).toUpperCase()
      : undefined;

    const search = req.query.search
      ? String(req.query.search)
      : req.query.q
        ? String(req.query.q)
        : undefined;

    const limit = req.query.limit !== undefined
      ? Number(req.query.limit)
      : undefined;

    const cursor = req.query.cursor
      ? String(req.query.cursor)
      : undefined;

    if (
      status &&
      !['PENDING', 'ACTIVE', 'REJECTED', 'INACTIVE'].includes(status)
    ) {
      return res.status(400).json({ error: 'Invalid astrologer status' });
    }

    if (
      level &&
      !['ASSOCIATE', 'SENIOR', 'EXPERT'].includes(level)
    ) {
      return res.status(400).json({ error: 'Invalid astrologer level' });
    }

    if (
      limit !== undefined &&
      (!Number.isInteger(limit) || limit <= 0)
    ) {
      return res.status(400).json({ error: 'Invalid pagination limit' });
    }

    const data = await adminService.listAstrologers({
      status: status as AstrologerStatus | undefined,
      level: level as AstrologerLevel | undefined,
      search,
      limit,
      cursor,
    });

    return res.json(data);
  } catch (err: any) {
    return res.status(500).json({
      error: err.message || 'Failed to list astrologers',
    });
  }
},

  getAstrologerDetails: async (req: Request, res: Response) => {
    try {
      const data = await adminService.getAstrologerDetails(req.params.id);
      return res.json(data);
    } catch (err: any) {
      const status = err.message === 'Astrologer not found' ? 404 : 500;
      return res.status(status).json({ error: err.message || 'Failed to load astrologer' });
    }
  },

  updateAstrologerStatus: async (req: Request, res: Response) => {
    try {
      const status = String(req.body.status || '').toUpperCase() as AstrologerStatus;
      if (!['PENDING', 'ACTIVE', 'REJECTED', 'INACTIVE'].includes(status)) {
        return res.status(400).json({ error: 'Invalid astrologer status' });
      }
      const data = await adminService.updateAstrologerStatus(
        req.params.id,
        status,
        req.body.note,
        req.user?.id
      );
      return res.json(data);
    } catch (err: any) {
      return res.status(400).json({ error: err.message || 'Failed to update astrologer status' });
    }
  },

  updateAstrologerConfig: async (req: Request, res: Response) => {
    try {
      const data = await adminService.updateAstrologerConfig(req.params.id, req.body, req.user?.id);
      return res.json(data);
    } catch (err: any) {
      return res.status(400).json({ error: err.message || 'Failed to update astrologer config' });
    }
  },

  reviewAstrologerDocument: async (req: Request, res: Response) => {
    try {
      const status = String(req.body.status || '').toUpperCase() as DocumentStatus;
      if (!['APPROVED', 'REJECTED', 'PENDING'].includes(status)) {
        return res.status(400).json({ error: 'Invalid document status' });
      }
      const data = await adminService.reviewAstrologerDocument(
        req.params.docId,
        status,
        req.body.note,
        req.user?.id
      );
      return res.json(data);
    } catch (err: any) {
      return res.status(400).json({ error: err.message || 'Failed to review document' });
    }
  },

  listUsers: async (req: Request, res: Response) => {
    try {
      const status = req.query.status ? (String(req.query.status).toUpperCase() as UserStatus) : undefined;
      const q = req.query.q ? String(req.query.q) : undefined;
      const data = await adminService.listUsers(status, q);
      return res.json(data);
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Failed to list users' });
    }
  },

  getUserDetails: async (req: Request, res: Response) => {
    try {
      const data = await adminService.getUserDetails(req.params.id);
      return res.json(data);
    } catch (err: any) {
      const status = err.message === 'User not found' ? 404 : 500;
      return res.status(status).json({ error: err.message || 'Failed to load user' });
    }
  },

  updateUserStatus: async (req: Request, res: Response) => {
    try {
      const status = String(req.body.status || '').toUpperCase() as UserStatus;
      if (!['ACTIVE', 'INACTIVE', 'SUSPENDED'].includes(status)) {
        return res.status(400).json({ error: 'Invalid user status' });
      }
      const data = await adminService.updateUserStatus(
        req.params.id,
        status,
        req.body.isSpecialVideo,
        req.user?.id
      );
      return res.json(data);
    } catch (err: any) {
      return res.status(400).json({ error: err.message || 'Failed to update user' });
    }
  },

  adjustUserWallet: async (req: Request, res: Response) => {
    try {
      const direction = String(req.body.direction || 'CREDIT').toUpperCase() as LedgerDirection;
      if (!['CREDIT', 'DEBIT'].includes(direction)) {
        return res.status(400).json({ error: 'direction must be CREDIT or DEBIT' });
      }
      const data = await adminService.adjustUserWallet({
        userId: req.params.id,
        amount: Number(req.body.amount),
        direction,
        description: req.body.description || `Admin ${direction.toLowerCase()} adjustment`,
        adminId: req.user?.id,
      });
      return res.json(data);
    } catch (err: any) {
      return res.status(400).json({ error: err.message || 'Failed to adjust wallet' });
    }
  },

  getFinance: async (req: Request, res: Response) => {
    try {
      const data = await adminService.getFinance(
        req.query.from ? String(req.query.from) : undefined,
        req.query.to ? String(req.query.to) : undefined
      );
      return res.json(data);
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Failed to load finance summary' });
    }
  },

  listPayouts: async (req: Request, res: Response) => {
    try {
      const status = req.query.status ? (String(req.query.status).toUpperCase() as PayoutStatus) : undefined;
      const data = await adminService.listPayouts(status);
      return res.json(data);
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Failed to list payouts' });
    }
  },

  updatePayoutStatus: async (req: Request, res: Response) => {
    try {
      const status = String(req.body.status || '').toUpperCase() as PayoutStatus;
      if (!['PENDING', 'PROCESSING', 'PAID', 'FAILED'].includes(status)) {
        return res.status(400).json({ error: 'Invalid payout status' });
      }
      const data = await adminService.updatePayoutStatus(
        req.params.id,
        status,
        req.body.reference,
        req.user?.id
      );
      return res.json(data);
    } catch (err: any) {
      return res.status(400).json({ error: err.message || 'Failed to update payout' });
    }
  },

  getSettings: async (_req: Request, res: Response) => {
    try {
      const data = await adminService.getSettings();
      return res.json(data);
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Failed to load settings' });
    }
  },

};
