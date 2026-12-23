import { Router } from 'express';
import { asyncRoute } from '../lib/http';
import { userService } from '../services/user.service';
import { prisma } from '../config/database.config';
import { envConfig } from '../config/env.config';

const router = Router();

router.get('/daily', asyncRoute(async (req, res) => {
  const date = typeof req.query.date === 'string' ? req.query.date : undefined;
  const rashi = typeof req.query.rashi === 'string' ? req.query.rashi : undefined;
  res.json(await userService.dailyContent(date, rashi));
}));

export default router;

export const offersRouter = Router();
offersRouter.get('/', asyncRoute(async (req, res) => {
  const audience = typeof req.query.audience === 'string' ? req.query.audience : undefined;
  res.json(await userService.offers(audience));
}));

export const configRouter = Router();
configRouter.get('/support', asyncRoute(async (req, res) => {
  const audience = typeof req.query.audience === 'string' ? req.query.audience : undefined;
  res.json(await userService.supportConfig(audience));
}));

export const realtimeRouter = Router();
realtimeRouter.post('/ticket', asyncRoute(async (req, res) => {
  const { createRealtimeTicket } = await import('../services/auth.service');
  const principal = req.principal;
  if (!principal) return res.status(401).json({ error: 'Missing or invalid authorization token' });
  const ticket = createRealtimeTicket(principal.id, principal.role);
  res.json({ ticket, expiresInSeconds: envConfig.realtimeTicketTtlSeconds });
}));
