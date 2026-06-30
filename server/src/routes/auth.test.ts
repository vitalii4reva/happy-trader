import { test, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { getDb } from '../db/connection';
import { migrate } from '../db/migrate';

beforeAll(async () => {
  process.env.DB_PATH = ':memory:';
  await migrate(getDb());
});

const app = () => createApp();

test('login with demo/demo returns 200 + user + auth cookie (HttpOnly, SameSite=Lax)', async () => {
  const res = await request(app()).post('/api/auth/login').send({ username: 'demo', password: 'demo' });
  expect(res.status).toBe(200);
  expect(res.body.username).toBe('demo');
  expect(res.body.passwordHash).toBeUndefined(); // never leak hash
  const cookie = (res.headers['set-cookie'] as unknown as string[])[0];
  expect(cookie).toMatch(/token=/);
  expect(cookie).toMatch(/HttpOnly/i);
  expect(cookie).toMatch(/SameSite=Lax/i);
});

test('login with wrong password returns 401', async () => {
  const res = await request(app()).post('/api/auth/login').send({ username: 'demo', password: 'nope' });
  expect(res.status).toBe(401);
});

test('login with missing fields returns 400', async () => {
  const res = await request(app()).post('/api/auth/login').send({ username: 'demo' });
  expect(res.status).toBe(400);
});

test('GET /api/auth/me without cookie returns 401', async () => {
  const res = await request(app()).get('/api/auth/me');
  expect(res.status).toBe(401);
});

test('GET /api/auth/me after login returns the user', async () => {
  const agent = request.agent(app());
  await agent.post('/api/auth/login').send({ username: 'demo', password: 'demo' });
  const res = await agent.get('/api/auth/me');
  expect(res.status).toBe(200);
  expect(res.body.username).toBe('demo');
  expect(res.body.settings).toEqual({}); // no explicit theme → client follows the OS
});

test('logout returns 204', async () => {
  const res = await request(app()).post('/api/auth/logout');
  expect(res.status).toBe(204);
});
