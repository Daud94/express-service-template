import { Pool } from 'pg';
import { createApp } from './app';
import { loadConfig } from './config';

const config = loadConfig();
const pool = config.DATABASE_URL ? new Pool({ connectionString: config.DATABASE_URL }) : null;

const app = createApp(config, pool ? [{ name: 'db', check: async () => void (await pool.query('SELECT 1')) }] : []);
const server = app.listen(config.PORT, () => console.log(JSON.stringify({ level: 'info', message: `listening on ${config.PORT}` })));

// Crash loudly on unexpected async errors so the platform restarts the instance.
process.on('unhandledRejection', (reason) => {
  console.error(JSON.stringify({ level: 'fatal', message: 'unhandledRejection', reason: String(reason) }));
  process.exit(1);
});
process.on('SIGTERM', () => server.close(() => pool?.end().finally(() => process.exit(0))));
