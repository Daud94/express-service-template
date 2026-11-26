import { Router } from 'express';
import { z } from 'zod';
import type { Config } from '../config';
import { validateBody } from '../lib/validate';
import { authenticate } from '../middleware/auth';

/** Endpoints for the WayaGram mobile app. Replace the example with the service's features. */
export function mobileRouter(config: Config) {
  const router = Router();
  router.use(authenticate(config));

  router.get('/me', (req, res) => {
    res.json({ id: req.user!.sub });
  });

  const Echo = z.object({ message: z.string().min(1).max(500) });
  router.post('/echo', validateBody(Echo), (req, res) => {
    res.status(201).json({ message: req.body.message });
  });

  return router;
}
