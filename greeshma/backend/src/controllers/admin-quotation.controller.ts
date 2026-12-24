import { Request, Response } from 'express';
import { adminQuotationService } from '../services/admin-quotation.service';

export const adminQuotationController = {
  getQuotations: async (req: Request, res: Response) => {
    try {
      const status = String(req.query.status || 'ALL').toLocaleUpperCase();
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));

      const allowedStatuses = ['ALL', 'PENDING', 'SENT_WHATSAPP', 'PAID'];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid quotation status',
        });
      }

      const result = await adminQuotationService.getQuotations(
        status,
        page,
        limit
      );

      return res.status(200).json({
        success: true,
        data: result.quotations,
        pagination: result.pagination,
      });
    } catch (err: any) {
      console.error('Get quotations error:', err);

      return res.status(500).json({
        success: false,
        message: 'Failed to fetch quotations',
      });
    }
  },
  updateQuotationStatus: async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const allowedStatuses = ['PENDING', 'SENT_WHATSAPP', 'PAID'];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid quotation status',
        });
      }

      const quotation = await adminQuotationService.updateQuotationStatus(
        id,
        status
      );

      return res.status(200).json({
        success: true,
        message: 'Quotation status updated successfully',
        data: quotation,
      });
    } catch (error) {
      console.error('Update quotation status error:', error);

      return res.status(500).json({
        success: false,
        message: 'Failed to update quotation status',
      });
    }
  },
};