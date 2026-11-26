import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import type { Config } from './config';
import { HttpError } from './lib/http-error';
import { healthRouter, type HealthCheck } from './routes/health.routes';
import { adminRouter } from './routes/admin.routes';
import { internalRouter } from './routes/internal.routes';
import { mobileRouter } from './routes/mobile.routes';
import { webhooksRouter } from './routes/webhooks.routes';

/** Builds the app without listening, so tests can drive it with supertest. */
export function createApp(config: Config, checks: HealthCheck[] = []) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({ origin: config.CORS_ORIGINS, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false }));

  app.use(healthRouter(checks));
  app.use('/api/v1/mobile', mobileRouter(config));
  app.use('/api/v1/admin', adminRouter(config));
  app.use('/api/v1/internal', internalRouter(config));
  app.use('/api/v1/webhooks', webhooksRouter(config));

  app.use((_req, _res, next) => next(new HttpError(404, 'Not found')));
  // Global error handler: log details server-side, return a safe body.
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    const status = err instanceof HttpError ? err.status : 500;
    if (status >= 500) console.error(JSON.stringify({ level: 'error', path: req.path, message: (err as Error).message }));
    res.status(status).json({ error: status >= 500 ? 'Internal error' : (err as Error).message });
  });
  return app;
}
