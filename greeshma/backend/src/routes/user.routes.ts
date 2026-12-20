import { Router } from 'express';
import { prisma } from '../config/database.config';
import { authenticate, requireRole } from '../middlewares/auth.middleware';

const router = Router();

router.get('/me', authenticate, requireRole('USER'), async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, include: { ledgerEntries: { take: 10, orderBy: { createdAt: 'desc' } } } });
  res.json(user);
});

router.put('/me/birth-details', authenticate, requireRole('USER'), async (req, res) => {
  const { name, dob, birthTime, birthPlace, gender } = req.body;
  // Simple deterministic placeholder kundali/shani (real calc via Swiss Ephemeris can be plugged in)
  const kundaliJson = { lagna: 'Leo', moonSign: 'Cancer', sunSign: 'Aries', generatedAt: new Date().toISOString() };
  const shaniDetails = { status: 'Sade Sati - 2nd phase', note: 'Calculated placeholder; integrate Swiss Ephemeris for production.' };
  const user = await prisma.user.update({ where: { id: req.user!.id }, data: { name, dob, birthTime, birthPlace, gender, kundaliJson, shaniDetails } });
  res.json(user);
});

router.get('/me/history', authenticate, requireRole('USER'), async (req, res) => {
  const items = await prisma.consultation.findMany({ where: { userId: req.user!.id }, include: { astrologer: { select: { name: true, level: true } } }, orderBy: { createdAt: 'desc' } });
  res.json(items);
});
export default router;
