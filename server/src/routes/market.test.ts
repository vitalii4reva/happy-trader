import { test, expect, beforeAll, vi } from 'vitest';
import request from 'supertest';

// Avoid hitting the network — stub the history fetcher.
vi.mock('../market/history', () => ({
  fetchHistory: vi.fn(async () => [{ t: 1, o: 1, h: 2, l: 0.5, c: 1.5, v: 100 }]),
}));

import { createApp } from '../app';
import { getDb } from '../db/connection';
import { migrate } from '../db/migrate';
import { signToken } from '../auth/jwt';
import { AUTH_COOKIE } from '../auth/middleware';

let cookie: string;

beforeAll(async () => {
  process.env.DB_PATH = ':memory:';
  await migrate(getDb());
  cookie = `${AUTH_COOKIE}=${signToken({ uid: 1, username: 'demo' })}`;
});

test('GET /api/market/symbols requires auth (401 without cookie)', async () => {
  const res = await request(createApp()).get('/api/market/symbols');
  expect(res.status).toBe(401);
});

test('GET /api/market/symbols returns the 10-symbol pool', async () => {
  const res = await request(createApp()).get('/api/market/symbols').set('Cookie', cookie);
  expect(res.status).toBe(200);
  expect(res.body).toHaveLength(10);
  expect(res.body[0]).toHaveProperty('symbol');
});

test('GET /api/market/history/:symbol returns candles for a known symbol', async () => {
  const res = await request(createApp()).get('/api/market/history/AAPL').set('Cookie', cookie);
  expect(res.status).toBe(200);
  expect(Array.isArray(res.body)).toBe(true);
  expect(res.body[0]).toHaveProperty('c');
});

test('GET /api/market/history/:symbol returns 404 for unknown symbol', async () => {
  const res = await request(createApp()).get('/api/market/history/FAKE').set('Cookie', cookie);
  expect(res.status).toBe(404);
});
