import { test, expect } from 'vitest';
import request from 'supertest';
import { createApp } from './app';

test('GET /health returns ok with uptime', async () => {
  const res = await request(createApp()).get('/health');
  expect(res.status).toBe(200);
  expect(res.body.ok).toBe(true);
  expect(typeof res.body.uptime).toBe('number');
});

test('unknown route returns 404', async () => {
  const res = await request(createApp()).get('/nope-not-a-route');
  expect(res.status).toBe(404);
});
