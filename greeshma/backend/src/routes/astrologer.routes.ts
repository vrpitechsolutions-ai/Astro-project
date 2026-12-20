import { Router } from 'express';
import { prisma } from '../config/database.config';
import { authenticate, requireRole } from '../middlewares/auth.middleware';

const router = Router();

router.get('/', authenticate, async (_req, res) => {
  const list = await prisma.astrologer.findMany({ where: { status: 'ACTIVE' }, orderBy: { priorityScore: 'desc' }, select: { id: true, name: true, level: true, rating: true, totalCalls: true, languages: true, specialities: true, isOnline: true, audioEnabled: true, chatEnabled: true, videoEnabled: true, priorityScore: true } });
  res.json(list);
});

router.get('/me', authenticate, requireRole('ASTROLOGER'), async (req, res) => {
  const astro = await prisma.astrologer.findUnique({ where: { id: req.user!.id } });
  res.json(astro);
});

router.patch('/me/availability', authenticate, requireRole('ASTROLOGER'), async (req, res) => {
  const { isOnline, audioEnabled, chatEnabled, videoEnabled } = req.body;
  const astro = await prisma.astrologer.update({ where: { id: req.user!.id }, data: { isOnline, audioEnabled, chatEnabled, videoEnabled } });
  res.json(astro);
});

router.get('/me/earnings', authenticate, requireRole('ASTROLOGER'), async (req, res) => {
  const consultations = await prisma.consultation.findMany({ where: { astrologerId: req.user!.id, status: 'COMPLETED' }, orderBy: { createdAt: 'desc' } });
  const total = consultations.reduce((s, c) => s + c.astrologerEarning, 0);
  res.json({ total, count: consultations.length, consultations });
});

router.post('/apply', async (req, res) => {
  const { mobile, name, email, experienceYears, languages, specialities } = req.body;
  if (!mobile || !name) return res.status(400).json({ error: 'mobile and name required' });
  const astro = await prisma.astrologer.create({ data: { mobile, name, email, experienceYears: experienceYears || 1, languages: languages || ['English', 'Hindi'], specialities: specialities || ['Vedic'], status: 'PENDING' } });
  res.status(201).json({ message: 'Application submitted. Wait for admin approval.', astrologer: astro });
});
export default router;
