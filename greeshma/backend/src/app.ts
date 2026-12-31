import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { envConfig } from './config/env.config';
import routes from './routes';
import { errorMiddleware } from './middlewares/error.middleware';
import { apiLimiter } from './middlewares/rate-limit.middleware';
import { createApp } from './adminApp';
import { createDashboardRouter } from './adminDashboard'; // new
import { prisma } from './config/database.config';

export const app = express();

app.set('trust proxy', 1);
app.use(helmet());
const allowedOrigins = envConfig.clientOrigin
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
app.use(
  cors({
    origin:
      envConfig.nodeEnv === 'production'
        ? allowedOrigins.filter((o) => o !== '*')
        : envConfig.clientOrigin === '*'
          ? true
          : allowedOrigins,
    credentials: true,
  }),
);
app.use(express.json({
  limit: '1mb',
  verify: (req, _res, buf) => {
    (req as express.Request & { rawBody?: Buffer }).rawBody = Buffer.from(buf);
  },
}));
app.use(apiLimiter);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'astroconnect-backend', env: envConfig.nodeEnv, time: new Date().toISOString() });
});

app.use(createApp(prisma));   // must be above '/api'
app.use(createDashboardRouter(prisma));   // new: must also be above '/api'
app.use('/api', routes);
app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
app.use(errorMiddleware);