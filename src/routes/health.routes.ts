import { Router } from 'express';

export interface HealthCheck {
  name: string;
  check: () => Promise<void>;
}

/** Liveness + dependency status. Returns 503 when any dependency is down so probes and the platform notice. */
export function healthRouter(checks: HealthCheck[]) {
  const router = Router();
  router.get('/health', async (_req, res) => {
    const results = await Promise.all(
      checks.map(async (c) => {
        try {
          await c.check();
          return [c.name, 'up'] as const;
        } catch {
          return [c.name, 'down'] as const;
        }
      }),
    );
    const checksBody = Object.fromEntries(results);
    const ok = results.every(([, s]) => s === 'up');
    res.status(ok ? 200 : 503).json({ status: ok ? 'ok' : 'degraded', checks: checksBody });
  });
  return router;
}
