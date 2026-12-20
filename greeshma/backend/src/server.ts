import http from 'http';
import { Server } from 'socket.io';
import { app } from './app';
import { envConfig } from './config/env.config';
import { setupSockets } from './sockets';
import { prisma } from './config/database.config';

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: envConfig.clientOrigin === '*' ? true : envConfig.clientOrigin.split(',') },
});

setupSockets(io);

async function start() {
  try {
    await prisma.$connect();
    console.log('Database connected');
  } catch (e) {
    console.error('Database connection failed. Check DATABASE_URL.', e);
    process.exit(1);
  }

  server.listen(envConfig.port, () => {
    console.log(`AstroConnect Backend running on http://localhost:${envConfig.port} [${envConfig.nodeEnv}]`);
  });
}

const shutdown = async (signal: string) => {
  console.log(`${signal} received, shutting down...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

start();
