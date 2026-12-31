import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRole } from '../middlewares/auth.middleware';
import { asyncRoute, parseBody } from '../lib/http';
import { prisma } from '../config/database.config';
import { userService } from '../services/user.service';
import { fcmGateway } from '../services/fcm-gateway.service';

const router = Router();

const patchMeSchema = z.object({ name: z.string().min(1).optional() });
const birthSchema = z.object({
  name: z.string().min(1).optional(),
  dob: z.string().min(1),
  birthTime: z.string().min(1),
  birthPlace: z.string().min(1),
  gender: z.string().min(1),
  timeUnknown: z.boolean().optional(),
});
const preferencesSchema = z.object({
  language: z.string().min(1).optional(),
  notificationTime: z.string().min(1).optional(),
  dailyHoroscope: z.boolean().optional(),
});

router.get('/me', authenticate, requireRole('USER'), asyncRoute(async (req, res) => res.json(await userService.getMe(req.user!.id))));
router.patch('/me', authenticate, requireRole('USER'), asyncRoute(async (req, res) => res.json(await userService.patchMe(req.user!.id, parseBody(patchMeSchema, req.body)))));
router.put('/me/birth-details', authenticate, requireRole('USER'), asyncRoute(async (req, res) => res.json(await userService.saveBirthDetails(req.user!.id, parseBody(birthSchema, req.body)))));
router.patch('/me/preferences', authenticate, requireRole('USER'), asyncRoute(async (req, res) => res.json(await userService.patchPreferences(req.user!.id, parseBody(preferencesSchema, req.body)))));
router.post('/me/fcm-token', authenticate, asyncRoute(async (req, res) => {
  const { fcmToken } = parseBody(z.object({ fcmToken: z.string().min(1) }), req.body);
  await fcmGateway.registerToken(req.user!.id, fcmToken);
  res.json({ ok: true });
}));
router.get('/me/kundali', authenticate, requireRole('USER'), asyncRoute(async (req, res) => res.json(await userService.getKundali(req.user!.id))));
router.get('/me/history', authenticate, requireRole('USER'), asyncRoute(async (req, res) => {
  const items = await prisma.consultation.findMany({
    where: { userId: req.user!.id },
    include: { astrologer: { select: { name: true, level: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(items);
}));

export default router;
