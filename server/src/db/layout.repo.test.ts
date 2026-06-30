import { test, expect, beforeEach } from 'vitest';
import { createDb, type DB } from './connection';
import { migrate } from './migrate';
import * as layout from './layout.repo';

let db: DB;
let demoId: number;

beforeEach(async () => {
  db = createDb(':memory:');
  await migrate(db);
  demoId = (db.prepare("SELECT id FROM users WHERE username='demo'").get() as { id: number }).id;
});

test('get returns null when no layout saved', () => {
  expect(layout.get(db, demoId)).toBeNull();
});

test('put then get round-trips the mosaic tree', () => {
  const tree = { direction: 'row', first: 'w1', second: 'w2', splitPercentage: 50 };
  layout.put(db, demoId, tree);
  expect(layout.get(db, demoId)).toEqual(tree);
});

test('put upserts (second write wins)', () => {
  layout.put(db, demoId, { v: 1 });
  layout.put(db, demoId, { v: 2 });
  expect(layout.get(db, demoId)).toEqual({ v: 2 });
});
