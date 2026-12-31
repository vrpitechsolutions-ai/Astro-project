import { Request, Response } from 'express';
import { envConfig } from '../config/env.config';
import { asyncRoute } from '../lib/http';
import { authService } from '../services/auth.service';

const REFRESH_COOKIE_NAME = 'astro_refresh_token';

function setRefreshCookie(res: Response, token?: string) {
  if (!token) return;
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: !envConfig.isDev,
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
}

function readRefreshCookie(req: Request): string | undefined {
  const raw = req.headers.cookie;
  if (!raw) return undefined;
  const match = raw.split(';').map((s) => s.trim()).find((s) => s.startsWith(`${REFRESH_COOKIE_NAME}=`));
  return match ? decodeURIComponent(match.slice(REFRESH_COOKIE_NAME.length + 1)) : undefined;
}

export const authController = {
  sendOtp: asyncRoute(async (req: Request, res: Response) => res.json(await authService.sendOtp(req.body))),
  verifyOtp: asyncRoute(async (req: Request, res: Response) => res.json(await authService.verifyOtp(req.body))),
  signup: asyncRoute(async (req: Request, res: Response) => {
    const result = await authService.signup(req.body);
    setRefreshCookie(res, result.refreshToken);
    res.status(201).json(result);
  }),
  login: asyncRoute(async (req: Request, res: Response) => {
    const result = await authService.login(req.body);
    setRefreshCookie(res, result.refreshToken);
    res.json(result);
  }),
  refresh: asyncRoute(async (req: Request, res: Response) => {
    const refreshToken = req.body?.refreshToken || readRefreshCookie(req);
    const result = await authService.refresh({ refreshToken });
    setRefreshCookie(res, result.refreshToken);
    res.json(result);
  }),
  logout: asyncRoute(async (req: Request, res: Response) => {
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
    res.json(await authService.logout(req.body || {}, req.principal));
  }),
  me: asyncRoute(async (req: Request, res: Response) => res.json(await authService.me(req.principal!))),
  adminLogin: asyncRoute(async (req: Request, res: Response) => res.json(await authService.adminLogin(req.body))),
};
