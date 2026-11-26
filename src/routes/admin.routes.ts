import { Router } from 'express';
import type { Config } from '../config';
import { authenticate, requireRole } from '../middleware/auth';

/** Back-office endpoints: authenticated and admin-only. */
export function adminRouter(config: Config) {
  const router = Router();
  router.use(authenticate(config), requireRole('admin'));

  router.get('/stats', (_req, res) => {
    res.json({ ok: true });
  });

  return router;
}
