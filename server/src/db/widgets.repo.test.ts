import { test, expect, beforeEach } from 'vitest';
import { createDb, type DB } from './connection';
import { migrate } from './migrate';
import * as widgets from './widgets.repo';

let db: DB;
let demoId: number;
let otherId: number;

beforeEach(async () => {
  db = createDb(':memory:');
  await migrate(db);
  demoId = (db.prepare("SELECT id FROM users WHERE username='demo'").get() as { id: number }).id;
  otherId = Number(
    db
      .prepare("INSERT INTO users (username, password_hash, display_name) VALUES ('other','x','Other')")
      .run().lastInsertRowid,
  );
});

test('create then list returns the widget', () => {
  const w = widgets.create(db, demoId, { type: 'candle', symbols: ['AAPL'], config: { interval: '1d' } });
  expect(w.id).toBeTruthy();
  const list = widgets.list(db, demoId);
  expect(list).toHaveLength(1);
  expect(list[0]).toMatchObject({ type: 'candle', symbols: ['AAPL'], config: { interval: '1d' } });
});

test('list is isolated per user', () => {
  widgets.create(db, demoId, { type: 'text', symbols: [], config: { content: 'mine' } });
  expect(widgets.list(db, otherId)).toHaveLength(0);
  expect(widgets.list(db, demoId)).toHaveLength(1);
});

test('update changes own widget symbols + config', () => {
  const w = widgets.create(db, demoId, { type: 'bar', symbols: ['AAPL'], config: {} });
  const updated = widgets.update(db, w.id, demoId, { symbols: ['AAPL', 'TSLA'], config: { metric: 'change' } });
  expect(updated?.symbols).toEqual(['AAPL', 'TSLA']);
  expect(updated?.config).toEqual({ metric: 'change' });
});

test("update of another user's widget returns undefined and does not mutate", () => {
  const w = widgets.create(db, demoId, { type: 'bar', symbols: ['AAPL'], config: {} });
  expect(widgets.update(db, w.id, otherId, { symbols: ['HACK'] })).toBeUndefined();
  expect(widgets.list(db, demoId)[0].symbols).toEqual(['AAPL']);
});

test('remove deletes own (true) but not others (false)', () => {
  const w = widgets.create(db, demoId, { type: 'pie', symbols: ['AAPL'], config: {} });
  expect(widgets.remove(db, w.id, otherId)).toBe(false);
  expect(widgets.remove(db, w.id, demoId)).toBe(true);
  expect(widgets.list(db, demoId)).toHaveLength(0);
});
