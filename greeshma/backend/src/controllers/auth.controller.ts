import { Request, Response } from 'express';
import { authService } from '../services/auth.service';

export const authController = {
  sendOtp: async (req: Request, res: Response) => {
    try {
      const { mobile, role } = req.body;
      const result = await authService.sendOtp(mobile, role);
      return res.json(result);
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  },

  signup: async (req: Request, res: Response) => {
    try {
      const result = await authService.signup(req.body);
      return res.status(201).json(result);
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  },

  login: async (req: Request, res: Response) => {
    try {
      const { mobile, otp, role } = req.body;
      const result = await authService.login(mobile, otp, role);
      return res.json(result);
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  },

  verifyOtp: async (req: Request, res: Response) => {
    try {
      const { mobile, otp, role } = req.body;
      const result = await authService.verifyOtp(mobile, otp, role);
      return res.json(result);
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  },

  adminLogin: async (req: Request, res: Response) => {
    try {
      const { email, password, twoFactorCode } = req.body;
      const result = await authService.adminLogin(email, password, twoFactorCode);
      return res.json(result);
    } catch (err: any) {
      return res.status(401).json({ error: err.message });
    }
  },
};
