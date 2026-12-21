import { Request, Response } from 'express';
import { asyncRoute } from '../lib/http';
import { authService } from '../services/auth.service';

export const authController = {
  sendOtp: asyncRoute(async (req: Request, res: Response) => res.json(await authService.sendOtp(req.body))),
  verifyOtp: asyncRoute(async (req: Request, res: Response) => res.json(await authService.verifyOtp(req.body))),
  signup: asyncRoute(async (req: Request, res: Response) => res.status(201).json(await authService.signup(req.body))),
  login: asyncRoute(async (req: Request, res: Response) => res.json(await authService.login(req.body))),
  refresh: asyncRoute(async (req: Request, res: Response) => res.json(await authService.refresh(req.body))),
  logout: asyncRoute(async (req: Request, res: Response) => res.json(await authService.logout(req.body || {}, req.principal))),
  me: asyncRoute(async (req: Request, res: Response) => res.json(await authService.me(req.principal!))),
  adminLogin: asyncRoute(async (req: Request, res: Response) => res.json(await authService.adminLogin(req.body))),
};
