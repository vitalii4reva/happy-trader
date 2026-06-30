import { test, expect, beforeEach } from 'vitest';
import { createDb, type DB } from './connection';
import { migrate } from './migrate';

let db: DB;
beforeEach(async () => {
  db = createDb(':memory:');
  await migrate(db);
});

test('creates the three tables', () => {
  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table'")
    .all()
    .map((r) => (r as { name: string }).name);
  expect(tables).toEqual(expect.arrayContaining(['users', 'widgets', 'dashboard_layout']));
});

test('seeds exactly one demo user with empty settings (theme follows the OS)', () => {
  const rows = db.prepare("SELECT settings FROM users WHERE username='demo'").all();
  expect(rows).toHaveLength(1);
  expect(JSON.parse((rows[0] as { settings: string }).settings)).toEqual({});
});

test('is idempotent — running twice keeps one demo user', async () => {
  await migrate(db);
  const { c } = db.prepare("SELECT COUNT(*) c FROM users WHERE username='demo'").get() as { c: number };
  expect(c).toBe(1);
});

test('enforces foreign keys (widget with missing user rejected)', () => {
  expect(() =>
    db.prepare("INSERT INTO widgets (id, user_id, type) VALUES ('w1', 9999, 'text')").run(),
  ).toThrow();
});
