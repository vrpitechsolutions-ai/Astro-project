import { Router } from 'express';
import { z } from 'zod';
import { asyncRoute, parseBody } from '../lib/http';
import { authenticate } from '../middlewares/auth.middleware';
import { prisma } from '../config/database.config';

const router = Router();
router.use(authenticate);

const ticketSchema = z.object({
  subject: z.string().min(1),
  description: z.string().min(1),
  category: z.string().optional(),
});

router.get('/tickets', asyncRoute(async (req, res) => {
  const items = await prisma.supportTicket.findMany({
    where: { principalId: req.user!.id, role: req.user!.role },
    orderBy: { createdAt: 'desc' },
    include: { messages: { orderBy: { createdAt: 'asc' } } },
  });
  res.json({ items });
}));

router.post('/tickets', asyncRoute(async (req, res) => {
  const input = parseBody(ticketSchema, req.body);
  const ticket = await prisma.supportTicket.create({
    data: { principalId: req.user!.id, role: req.user!.role, ...input },
  });
  res.status(201).json(ticket);
}));

router.post('/tickets/:id/messages', asyncRoute(async (req, res) => {
  const body = String(req.body?.body || '').trim();
  if (!body) return res.status(400).json({ error: 'body is required' });
  const ticket = await prisma.supportTicket.findFirst({ where: { id: req.params.id, principalId: req.user!.id } });
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
  const message = await prisma.supportMessage.create({
    data: { ticketId: ticket.id, senderId: req.user!.id, senderRole: req.user!.role, body },
  });
  res.status(201).json(message);
}));

export default router;
