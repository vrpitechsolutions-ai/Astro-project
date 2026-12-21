import { io, Socket } from 'socket.io-client';
import { API_BASE_URL } from '../lib/api/config';

type SocketHandlers = {
  [event: string]: ((payload: any) => void) | undefined;
};

let socket: Socket | null = null;

export function connectSocket(accessToken: string, handlers: SocketHandlers = {}) {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
  socket = io(API_BASE_URL, {
    transports: ['websocket'],
    autoConnect: true,
    auth: { token: accessToken },
    query: { token: accessToken },
  });
  Object.entries(handlers).forEach(([event, handler]) => {
    if (handler) socket?.on(event, handler);
  });
  return socket;
}

export function disconnectSocket() {
  if (!socket) return;
  socket.removeAllListeners();
  socket.disconnect();
  socket = null;
}

export function emitSocket(event: string, payload?: unknown) {
  socket?.emit(event, payload);
}
