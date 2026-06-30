import { test, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { getDb } from '../db/connection';
import { migrate } from '../db/migrate';
import { signToken } from '../auth/jwt';
import { AUTH_COOKIE } from '../auth/middleware';

// Shared in-memory DB + a demo (uid 1) auth cookie, mirroring market.test.ts.
let cookie: string;

beforeAll(async () => {
  process.env.DB_PATH = ':memory:';
  await migrate(getDb());
  cookie = `${AUTH_COOKIE}=${signToken({ uid: 1, username: 'demo' })}`;
});

let createdId = '';

test('GET /api/widgets requires auth (401 without cookie)', async () => {
  const res = await request(createApp()).get('/api/widgets');
  expect(res.status).toBe(401);
});

test('GET /api/widgets is empty for a fresh user', async () => {
  const res = await request(createApp()).get('/api/widgets').set('Cookie', cookie);
  expect(res.status).toBe(200);
  expect(res.body).toEqual([]);
});

test('POST /api/widgets creates a widget (201) with a generated id', async () => {
  const res = await request(createApp())
    .post('/api/widgets')
    .set('Cookie', cookie)
    .send({ type: 'datagrid', symbols: ['AAPL', 'TSLA'], config: {} });
  expect(res.status).toBe(201);
  expect(res.body.id).toBeTruthy();
  expect(res.body).toMatchObject({ type: 'datagrid', symbols: ['AAPL', 'TSLA'] });
  createdId = res.body.id;
});

test('POST defaults symbols/config when omitted', async () => {
  const res = await request(createApp())
    .post('/api/widgets')
    .set('Cookie', cookie)
    .send({ type: 'text' });
  expect(res.status).toBe(201);
  expect(res.body.symbols).toEqual([]);
  expect(res.body.config).toEqual({});
  // keep the suite's widget count predictable
  await request(createApp()).delete(`/api/widgets/${res.body.id}`).set('Cookie', cookie);
});

test('POST rejects an unknown widget type (400)', async () => {
  const res = await request(createApp())
    .post('/api/widgets')
    .set('Cookie', cookie)
    .send({ type: 'gauge', symbols: [], config: {} });
  expect(res.status).toBe(400);
});

test('POST rejects an unknown symbol (400)', async () => {
  const res = await request(createApp())
    .post('/api/widgets')
    .set('Cookie', cookie)
    .send({ type: 'datagrid', symbols: ['NOPE'], config: {} });
  expect(res.status).toBe(400);
});

test('GET returns the created widget', async () => {
  const res = await request(createApp()).get('/api/widgets').set('Cookie', cookie);
  expect(res.status).toBe(200);
  expect(res.body).toHaveLength(1);
  expect(res.body[0].id).toBe(createdId);
});

test('PATCH updates symbols (200)', async () => {
  const res = await request(createApp())
    .patch(`/api/widgets/${createdId}`)
    .set('Cookie', cookie)
    .send({ symbols: ['AAPL'] });
  expect(res.status).toBe(200);
  expect(res.body.symbols).toEqual(['AAPL']);
});

test('PATCH of a missing widget is 404', async () => {
  const res = await request(createApp())
    .patch('/api/widgets/does-not-exist')
    .set('Cookie', cookie)
    .send({ symbols: ['AAPL'] });
  expect(res.status).toBe(404);
});

test('DELETE removes the widget (204) then it is gone', async () => {
  const del = await request(createApp()).delete(`/api/widgets/${createdId}`).set('Cookie', cookie);
  expect(del.status).toBe(204);
  const res = await request(createApp()).get('/api/widgets').set('Cookie', cookie);
  expect(res.body).toEqual([]);
});

test('DELETE of a missing widget is 404', async () => {
  const res = await request(createApp()).delete('/api/widgets/does-not-exist').set('Cookie', cookie);
  expect(res.status).toBe(404);
});

test('GET /api/layout requires auth (401 without cookie)', async () => {
  const res = await request(createApp()).get('/api/layout');
  expect(res.status).toBe(401);
});

test('GET /api/layout is null before anything is saved', async () => {
  const res = await request(createApp()).get('/api/layout').set('Cookie', cookie);
  expect(res.status).toBe(200);
  expect(res.body).toBeNull();
});

test('PUT /api/layout saves the tree (204) and GET returns it', async () => {
  const tree = { direction: 'row', first: 'a', second: 'b' };
  const put = await request(createApp())
    .put('/api/layout')
    .set('Cookie', cookie)
    .send({ layout: tree });
  expect(put.status).toBe(204);
  const res = await request(createApp()).get('/api/layout').set('Cookie', cookie);
  expect(res.body).toEqual(tree);
});

test('PUT /api/layout accepts null (cleared dashboard)', async () => {
  const put = await request(createApp())
    .put('/api/layout')
    .set('Cookie', cookie)
    .send({ layout: null });
  expect(put.status).toBe(204);
  const res = await request(createApp()).get('/api/layout').set('Cookie', cookie);
  expect(res.body).toBeNull();
});

test('PUT /api/layout without a layout field is 400', async () => {
  const res = await request(createApp()).put('/api/layout').set('Cookie', cookie).send({});
  expect(res.status).toBe(400);
});
