import { createHmac, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { Config } from '../config';
import { HttpError } from '../lib/http-error';

export interface AuthUser {
  sub: string;
  roles: string[];
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

const safeEqual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Verifies the bearer JWT issued by auth-service. */
export const authenticate = (config: Config) => (req: Request, _res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  if (!token) return next(new HttpError(401, 'Missing token'));
  try {
    req.user = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] }) as AuthUser;
    next();
  } catch {
    next(new HttpError(401, 'Invalid token'));
  }
};

export const requireRole = (role: string) => (req: Request, _res: Response, next: NextFunction) =>
  req.user?.roles?.includes(role) ? next() : next(new HttpError(403, 'Forbidden'));

/** Service-to-service calls carry the shared internal key. */
export const serviceAuth = (config: Config) => (req: Request, _res: Response, next: NextFunction) =>
  safeEqual(String(req.headers['x-internal-key'] ?? ''), config.INTERNAL_API_KEY) ? next() : next(new HttpError(403, 'Forbidden'));

/** HMAC-SHA256 signature over the raw JSON body, header x-signature (hex). */
export const verifyWebhookSignature = (config: Config) => (req: Request, _res: Response, next: NextFunction) => {
  const expected = createHmac('sha256', config.WEBHOOK_SECRET).update(JSON.stringify(req.body ?? {})).digest('hex');
  safeEqual(String(req.headers['x-signature'] ?? ''), expected) ? next() : next(new HttpError(401, 'Bad signature'));
};
