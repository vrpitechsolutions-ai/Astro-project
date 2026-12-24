import { Router } from 'express';
import { z } from 'zod';
import { asyncRoute, parseBody } from '../lib/http';
import { authenticate } from '../middlewares/auth.middleware';
import { listNotifications } from '../services/notification.service';
import { prisma } from '../config/database.config';

const router = Router();
router.use(authenticate);

router.get('/', asyncRoute(async (req, res) => {
  res.json(await listNotifications(req.user!.id, req.user!.role, req.query));
}));

router.post('/read-all', asyncRoute(async (req, res) => {
  await prisma.notification.updateMany({ where: { principalId: req.user!.id, role: req.user!.role, read: false }, data: { read: true } });
  res.json({ unreadCount: 0 });
}));

const registerSchema = z.object({
  token: z.string().min(4),
  platform: z.enum(['IOS', 'ANDROID', 'WEB']),
});

router.post('/register', asyncRoute(async (req, res) => {
  const input = parseBody(registerSchema, req.body);
  await prisma.deviceToken.upsert({
    where: { token: input.token },
    update: { principalId: req.user!.id, role: req.user!.role, platform: input.platform },
    create: { token: input.token, principalId: req.user!.id, role: req.user!.role, platform: input.platform },
  });
  res.json({ registered: true });
}));

export default router;
