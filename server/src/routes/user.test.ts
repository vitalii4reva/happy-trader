import { test, expect, beforeAll } from 'vitest';
import request from 'supertest';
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

test('PATCH /api/settings requires auth (401 without cookie)', async () => {
  const res = await request(createApp()).patch('/api/settings').send({ theme: 'light' });
  expect(res.status).toBe(401);
});

test('PATCH /api/settings updates the theme and returns the user', async () => {
  const res = await request(createApp())
    .patch('/api/settings')
    .set('Cookie', cookie)
    .send({ theme: 'light' });
  expect(res.status).toBe(200);
  expect(res.body.settings.theme).toBe('light');
});

test('PATCH /api/settings persists — a later /me reflects it', async () => {
  await request(createApp()).patch('/api/settings').set('Cookie', cookie).send({ theme: 'dark' });
  const me = await request(createApp()).get('/api/auth/me').set('Cookie', cookie);
  expect(me.body.settings.theme).toBe('dark');
});

test('PATCH /api/settings rejects an unknown theme (400)', async () => {
  const res = await request(createApp())
    .patch('/api/settings')
    .set('Cookie', cookie)
    .send({ theme: 'neon' });
  expect(res.status).toBe(400);
});

test('PATCH /api/profile requires auth (401 without cookie)', async () => {
  const res = await request(createApp()).patch('/api/profile').send({ displayName: 'X' });
  expect(res.status).toBe(401);
});

test('PATCH /api/profile updates the display name and persists', async () => {
  const res = await request(createApp())
    .patch('/api/profile')
    .set('Cookie', cookie)
    .send({ displayName: 'Ada Lovelace' });
  expect(res.status).toBe(200);
  expect(res.body.displayName).toBe('Ada Lovelace');
  const me = await request(createApp()).get('/api/auth/me').set('Cookie', cookie);
  expect(me.body.displayName).toBe('Ada Lovelace');
});

test('PATCH /api/profile rejects an empty name (400)', async () => {
  const res = await request(createApp())
    .patch('/api/profile')
    .set('Cookie', cookie)
    .send({ displayName: '   ' });
  expect(res.status).toBe(400);
});
