import { Server } from 'socket.io';
import { Role } from '@prisma/client';
import { verifyRealtimeTicket } from '../services/auth.service';
import { emitToConsultation, emitToPrincipal, setRealtimeServer } from './realtime';

export function setupSockets(io: Server) {
  setRealtimeServer(io);
  io.use((socket, next) => {
    const ticket = socket.handshake.auth?.ticket || socket.handshake.query?.ticket;
    if (!ticket || typeof ticket !== 'string') return next(new Error('Missing realtime ticket'));
    try {
      const claims = verifyRealtimeTicket(ticket);
      (socket.data as any).principal = claims;
      next();
    } catch {
      next(new Error('Invalid realtime ticket'));
    }
  });

  io.on('connection', (socket) => {
    const claims = (socket.data as any).principal as { id: string; role: Role };
    socket.join(`${claims.role.toLowerCase()}:${claims.id}`);
    socket.join(`role:${claims.role}`);

    socket.on('join:user', (userId: string) => socket.join(`user:${userId}`));
    socket.on('join:astrologer', (astroId: string) => socket.join(`astrologer:${astroId}`));
    socket.on('join:room', (roomId: string) => socket.join(roomId));
    socket.on('consultation:join', (consultationId: string) => socket.join(`consultation:${consultationId}`));

    socket.on('call:invite', (payload: { astrologerId: string; consultationId: string; userName: string }) => {
      emitToPrincipal('ASTROLOGER', payload.astrologerId, 'call:incoming', payload);
    });

    socket.on('chat:message', (payload: { roomId: string; sender: string; text: string; consultationId?: string }) => {
      const body = { ...payload, timestamp: new Date().toISOString() };
      socket.to(payload.roomId).emit('chat:message', body);
      if (payload.consultationId) emitToConsultation(payload.consultationId, 'message.created', body);
    });

    socket.on('message.send', (payload: { consultationId: string; body: string }) => {
      emitToConsultation(payload.consultationId, 'message.created', { ...payload, senderId: claims.id, createdAt: new Date().toISOString() });
    });

    socket.on('presence.heartbeat', () => socket.emit('presence.ack', { time: new Date().toISOString() }));
  });
}
