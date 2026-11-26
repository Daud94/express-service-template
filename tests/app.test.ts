import { createHmac } from 'node:crypto';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../src/app';
import { loadConfig } from '../src/config';

const config = loadConfig({
  NODE_ENV: 'test',
  JWT_SECRET: 'x'.repeat(32),
  INTERNAL_API_KEY: 'k'.repeat(32),
  WEBHOOK_SECRET: 'w'.repeat(16),
  CORS_ORIGINS: 'https://admin.wayagram.com',
});
const app = createApp(config, [{ name: 'db', check: async () => {} }]);
const token = (roles: string[] = []) => `Bearer ${jwt.sign({ sub: 'u1', roles }, config.JWT_SECRET)}`;

describe('health', () => {
  it('reports dependencies', () => request(app).get('/health').expect(200, { status: 'ok', checks: { db: 'up' } }));
  it('returns 503 when a dependency is down', () =>
    request(createApp(config, [{ name: 'db', check: async () => Promise.reject(new Error('down')) }])).get('/health').expect(503));
});

describe('mobile', () => {
  it('rejects anonymous calls', () => request(app).get('/api/v1/mobile/me').expect(401));
  it('returns the caller', () => request(app).get('/api/v1/mobile/me').set('Authorization', token()).expect(200, { id: 'u1' }));
  it('validates bodies', () => request(app).post('/api/v1/mobile/echo').set('Authorization', token()).send({ message: '' }).expect(400));
  it('echoes', () => request(app).post('/api/v1/mobile/echo').set('Authorization', token()).send({ message: 'hi' }).expect(201));
});

describe('admin', () => {
  it('requires the admin role', () => request(app).get('/api/v1/admin/stats').set('Authorization', token()).expect(403));
  it('allows admins', () => request(app).get('/api/v1/admin/stats').set('Authorization', token(['admin'])).expect(200));
});

describe('internal', () => {
  it('requires the internal key', () => request(app).get('/api/v1/internal/ping').expect(403));
  it('accepts the internal key', () => request(app).get('/api/v1/internal/ping').set('x-internal-key', config.INTERNAL_API_KEY).expect(200));
});

describe('webhooks', () => {
  const body = { event: 'x' };
  it('rejects unsigned payloads', () => request(app).post('/api/v1/webhooks/provider').send(body).expect(401));
  it('accepts signed payloads', () =>
    request(app)
      .post('/api/v1/webhooks/provider')
      .set('x-signature', createHmac('sha256', config.WEBHOOK_SECRET).update(JSON.stringify(body)).digest('hex'))
      .send(body)
      .expect(202));
});
