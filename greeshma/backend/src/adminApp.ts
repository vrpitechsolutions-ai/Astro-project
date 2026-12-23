import express, { type NextFunction, type Request, type Response } from "express";
import type { PrismaClient } from "@prisma/client";
import { AuthError, SESSION_MS, createAuthService } from "./auth.service";

const COOKIE = "admin_session";
const readToken = (req: Request) =>
  req.headers.cookie?.split("; ").find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);

const cookieOptions = {
  httpOnly: true,
  sameSite: "strict" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/api/admin",
};

export function createApp(db: PrismaClient) {
  const router = express.Router();
  const auth = createAuthService(db);

  router.use(express.json({ limit: "10kb" }));

  router.post("/api/admin/auth/login", async (req, res, next) => {
    try {
      res.json(await auth.login(req.body?.email, req.body?.password));
    } catch (err) { next(err); }
  });

  router.post("/api/admin/auth/verify-otp", async (req, res, next) => {
    try {
      const { sessionToken, admin } = await auth.verifyOtp(req.body?.mfaToken, req.body?.code);
      res.cookie(COOKIE, sessionToken, { ...cookieOptions, maxAge: SESSION_MS }).json({ admin });
    } catch (err) { next(err); }
  });

  router.get("/api/admin/me", async (req, res, next) => {
    try {
      res.json({ admin: await auth.authenticate(readToken(req)) });
    } catch (err) { next(err); }
  });

  router.post("/api/admin/auth/logout", async (req, res, next) => {
    try {
      await auth.logout(readToken(req));
      res.clearCookie(COOKIE, cookieOptions).status(204).end();
    } catch (err) { next(err); }
  });

  router.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (!(err instanceof AuthError)) return next(err);
    res.status(err.status).json({ code: err.code, message: err.message });
  });

  return router;
}