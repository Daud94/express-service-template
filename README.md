# WayaGram Express service template

Starting point for new WayaGram backend services. WayaGram Automation creates new repos from this template
(Phase 5) and commits the approved requirements into `docs/`.

Built in so a new service starts with a high audit score:
- helmet, CORS allow-list, rate limiting, 100 kb body limit, `x-powered-by` off
- zod request validation, global error handler that never leaks stack traces
- JWT auth for mobile/admin (role check), internal API key for service-to-service, HMAC-signed webhooks
- `/health` reporting dependency status (503 when degraded)
- config validated at startup; secrets only from the environment (AWS Secrets Manager / platform variables)
- Jest + supertest tests for every route group
- Docker: node 22 alpine, non-root, `HEALTHCHECK`; Render and Railway health checks configured
- GitHub Actions: CI, plus `deploy-staging` / `deploy-production` dispatched by the platform

Route prefixes follow the platform's audit conventions: `/api/v1/mobile`, `/api/v1/admin`, `/api/v1/internal`, `/api/v1/webhooks`.

## Run

```bash
cp env.example .env   # fill in the secrets
npm install
npm run dev
npm test
```

## Make it a GitHub template

Push this folder to `wayagram/express-service-template`, then in GitHub: Settings → Template repository. Set
`TEMPLATE_REPO=wayagram/express-service-template` for the platform worker.
