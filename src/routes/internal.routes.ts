import { Router } from 'express';
import type { Config } from '../config';
import { serviceAuth } from '../middleware/auth';

/** Called by other WayaGram services only (x-internal-key). */
export function internalRouter(config: Config) {
  const router = Router();
  router.use(serviceAuth(config));

  router.get('/ping', (_req, res) => {
    res.json({ pong: true });
  });

  return router;
}
