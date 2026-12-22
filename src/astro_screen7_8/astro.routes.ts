import { Router } from 'express';
import { AstroController } from './astro.controller';

const router = Router();
const controller = new AstroController();

// ==========================================
// 1. RANKING ROUTES
// ==========================================

router.get(
  '/ranking',
  controller.getRanking.bind(controller)
);

router.put(
  '/ranking/weights',
  controller.updateWeights.bind(controller)
);

// ==========================================
// 2. APPLICANT REVIEW ROUTES
// ==========================================

router.get(
  '/applicants/:id',
  controller.getApplicantReview.bind(controller)
);

router.put(
  '/documents/:docId',
  controller.verifyDocument.bind(controller)
);

router.put(
  '/applicants/:id/decision',
  controller.submitReviewDecision.bind(controller)
);

// NEW: Request More Information
router.put(
  '/applicants/:id/request-info',
  controller.requestMoreInfo.bind(controller)
);

// ==========================================
// 3. ASTROLOGERS LIST ROUTES
// ==========================================

// Add Astrologer
router.post(
  '/',
  controller.create.bind(controller)
);

// Get All Astrologers
router.get(
  '/',
  controller.getAll.bind(controller)
);

// ==========================================
// 4. ASTROLOGER PROFILE ROUTES
// ==========================================

// Update Profile Photo URL
router.put(
  '/:id/photo',
  controller.updatePhoto.bind(controller)
);

// Change Astrologer Level
router.put(
  '/:id/level',
  controller.changeLevel.bind(controller)
);

// Edit Payout Slab
router.put(
  '/:id/payout',
  controller.updatePayout.bind(controller)
);

// Promote Astrologer
router.put(
  '/:id/promote',
  controller.promote.bind(controller)
);

// Suspend Astrologer
router.put(
  '/:id/suspend',
  controller.suspend.bind(controller)
);

// Delete Astrologer
router.delete(
  '/:id',
  controller.remove.bind(controller)
);

// Get Astrologer Details
router.get(
  '/:id',
  controller.getOne.bind(controller)
);

export default router;