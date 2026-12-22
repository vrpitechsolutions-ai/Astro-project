import { Request, Response } from 'express';
import { AstroService } from './astro.service';

const astroService = new AstroService();

export class AstroController {

  // ==========================================
  // 1. ASTROLOGERS LIST
  // ==========================================

  async create(req: Request, res: Response) {
    try {
      const data = await astroService.addAstrologer(req.body);

      res.status(201).json({
        success: true,
        data
      });

    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: err.message
      });
    }
  }

  async getAll(req: Request, res: Response) {
    try {
      const { status, search } = req.query;

      const data = await astroService.getAllAstrologers(
        status as string | undefined,
        search as string | undefined
      );

      res.json(data);

    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: err.message
      });
    }
  }

  async getOne(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);

      const data = await astroService.getAstrologerDetails(id);

      res.json(data);

    } catch (err: any) {
      res.status(404).json({
        success: false,
        error: err.message
      });
    }
  }

  // ==========================================
  // 2. PROMOTE / SUSPEND / DELETE
  // ==========================================

  async promote(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);

      const data = await astroService.promoteAstrologer(id);

      res.json({
        success: true,
        message: 'Promoted to Expert',
        data
      });

    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: err.message
      });
    }
  }

  async suspend(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);

      const data = await astroService.suspendAstrologer(id);

      res.json({
        success: true,
        message: 'Astrologer suspended',
        data
      });

    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: err.message
      });
    }
  }

  async remove(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);

      await astroService.removeAstrologer(id);

      res.json({
        success: true,
        message: 'Astrologer deleted'
      });

    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: err.message
      });
    }
  }

  // ==========================================
  // 3. APPLICANT REVIEW
  // ==========================================

  async getApplicantReview(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);

      const data = await astroService.getApplicantWithDocs(id);

      res.json(data);

    } catch (err: any) {
      res.status(404).json({
        success: false,
        error: err.message
      });
    }
  }

  async verifyDocument(req: Request, res: Response) {
    try {
      const docId = Number(req.params.docId);
      const { status } = req.body;

      if (!['Verified', 'Rejected'].includes(status)) {
        res.status(400).json({
          success: false,
          error: 'Invalid document status'
        });
        return;
      }

      const data = await astroService.verifyDocument(
        docId,
        status
      );

      res.json({
        success: true,
        data
      });

    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: err.message
      });
    }
  }

  async submitReviewDecision(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);

      const data = await astroService.reviewDecision(
        id,
        req.body
      );

      res.json({
        success: true,
        data
      });

    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: err.message
      });
    }
  }

  // ==========================================
  // 4. RANKING
  // ==========================================

  async getRanking(req: Request, res: Response) {
    try {
      const tab =
        (req.query.tab as string) || 'priority';

      const data = await astroService.getRankingDashboard(tab);

      res.json(data);

    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: err.message
      });
    }
  }

  async updateWeights(req: Request, res: Response) {
    try {
      const data = await astroService.updateRankingWeights(
        req.body
      );

      res.json({
        success: true,
        data
      });

    } catch (err: any) {
      res.status(400).json({
        success: false,
        error: err.message
      });
    }
  }

  // ==========================================
  // 5. UPDATE PROFILE PHOTO - NEW
  // ==========================================

  async updatePhoto(req: Request, res: Response) {
    const id = Number(req.params.id);
    const { photo_url } = req.body ?? {};

    if (!Number.isSafeInteger(id) || id <= 0) {
      res.status(400).json({
        success: false,
        error: 'Invalid astrologer ID'
      });
      return;
    }

    if (
      typeof photo_url !== 'string' ||
      !/^https?:\/\/\S+$/i.test(photo_url)
    ) {
      res.status(400).json({
        success: false,
        error: 'Valid photo URL is required'
      });
      return;
    }

    // TODO: Connect AstroService and PostgreSQL
    res.status(501).json({
      success: false,
      error: 'Profile photo update is not implemented yet'
    });
  }

  // ==========================================
  // 6. CHANGE LEVEL - NEW
  // ==========================================

  async changeLevel(req: Request, res: Response) {
    const id = Number(req.params.id);
    const { level } = req.body ?? {};

    if (!Number.isSafeInteger(id) || id <= 0) {
      res.status(400).json({
        success: false,
        error: 'Invalid astrologer ID'
      });
      return;
    }

    if (!['Associate', 'Senior', 'Expert'].includes(level)) {
      res.status(400).json({
        success: false,
        error: 'Invalid astrologer level'
      });
      return;
    }

    // TODO: Connect AstroService and PostgreSQL
    res.status(501).json({
      success: false,
      error: 'Change level is not implemented yet'
    });
  }

  // ==========================================
  // 7. EDIT PAYOUT SLAB - NEW
  // ==========================================

  async updatePayout(req: Request, res: Response) {
    const id = Number(req.params.id);
    const { payout_per_min } = req.body ?? {};

    if (!Number.isSafeInteger(id) || id <= 0) {
      res.status(400).json({
        success: false,
        error: 'Invalid astrologer ID'
      });
      return;
    }

    if (
      typeof payout_per_min !== 'number' ||
      !Number.isFinite(payout_per_min) ||
      payout_per_min < 0
    ) {
      res.status(400).json({
        success: false,
        error: 'Invalid payout amount'
      });
      return;
    }

    // TODO: Connect AstroService and PostgreSQL
    res.status(501).json({
      success: false,
      error: 'Payout update is not implemented yet'
    });
  }

  // ==========================================
  // 8. REQUEST MORE INFORMATION - NEW
  // ==========================================

  async requestMoreInfo(req: Request, res: Response) {
    const id = Number(req.params.id);
    const { reason } = req.body ?? {};

    if (!Number.isSafeInteger(id) || id <= 0) {
      res.status(400).json({
        success: false,
        error: 'Invalid applicant ID'
      });
      return;
    }

    if (
      typeof reason !== 'string' ||
      !reason.trim()
    ) {
      res.status(400).json({
        success: false,
        error: 'Reason is required'
      });
      return;
    }

    // TODO: Connect AstroService and PostgreSQL
    res.status(501).json({
      success: false,
      error: 'Request more info is not implemented yet'
    });
  }

}