import { Server } from 'socket.io';
import { Role } from '@prisma/client';

let io: Server | null = null;

export function setRealtimeServer(server: Server) {
  io = server;
}

export function emitToRoom(room: string, event: string, payload: unknown) {
  io?.to(room).emit(event, payload);
}

export function emitToPrincipal(role: Role, id: string, event: string, payload: unknown) {
  emitToRoom(`${role.toLowerCase()}:${id}`, event, payload);
}

export function emitToRole(role: Role, event: string, payload: unknown) {
  emitToRoom(`role:${role}`, event, payload);
}

export function emitToConsultation(consultationId: string, event: string, payload: unknown) {
  emitToRoom(`consultation:${consultationId}`, event, payload);
}
