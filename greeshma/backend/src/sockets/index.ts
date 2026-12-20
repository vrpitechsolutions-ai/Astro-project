import { Server } from 'socket.io';

export function setupSockets(io: Server) {
  io.on('connection', (socket) => {
    socket.on('join:user', (userId: string) => socket.join(`user:${userId}`));
    socket.on('join:astrologer', (astroId: string) => socket.join(`astrologer:${astroId}`));

    socket.on('call:invite', (payload: { astrologerId: string; consultationId: string; userName: string }) => {
      io.to(`astrologer:${payload.astrologerId}`).emit('call:incoming', payload);
    });

    socket.on('chat:message', (payload: { roomId: string; sender: string; text: string }) => {
      io.to(payload.roomId).emit('chat:message', { ...payload, timestamp: new Date().toISOString() });
    });

    socket.on('join:room', (roomId: string) => socket.join(roomId));
  });
}
