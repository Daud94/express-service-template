import { Router } from 'express';
import type { Config } from '../config';
import { verifyWebhookSignature } from '../middleware/auth';

/** Callbacks from 3rd-party providers; every payload is signature-checked before processing. */
export function webhooksRouter(config: Config) {
  const router = Router();
  router.use(verifyWebhookSignature(config));

  router.post('/provider', (_req, res) => {
    res.status(202).json({ received: true });
  });

  return router;
}
