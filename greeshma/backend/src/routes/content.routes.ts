import { Router } from 'express';
import { asyncRoute } from '../lib/http';
import { userService } from '../services/user.service';

const router = Router();

router.get('/daily', asyncRoute(async (req, res) => {
  const date = typeof req.query.date === 'string' ? req.query.date : undefined;
  const rashi = typeof req.query.rashi === 'string' ? req.query.rashi : undefined;
  res.json(await userService.dailyContent(date, rashi));
}));

export default router;
