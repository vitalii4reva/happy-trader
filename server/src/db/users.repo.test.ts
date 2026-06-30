import { test, expect, beforeEach } from 'vitest';
import { createDb, type DB } from './connection';
import { migrate } from './migrate';
import * as users from './users.repo';

let db: DB;
beforeEach(async () => {
  db = createDb(':memory:');
  await migrate(db);
});

test('findByUsername returns demo with parsed settings + hash', () => {
  const u = users.findByUsername(db, 'demo');
  expect(u?.username).toBe('demo');
  expect(u?.displayName).toBe('Demo Trader');
  expect(u?.settings).toEqual({}); // seeded without a theme → follows the OS
  expect(u?.passwordHash).toBeTruthy();
});

test('findByUsername returns undefined for unknown user', () => {
  expect(users.findByUsername(db, 'nobody')).toBeUndefined();
});

test('findById round-trips', () => {
  const u = users.findByUsername(db, 'demo')!;
  expect(users.findById(db, u.id)?.username).toBe('demo');
});

test('update changes display_name and settings', () => {
  const u = users.findByUsername(db, 'demo')!;
  users.update(db, u.id, { displayName: 'Renamed', settings: { theme: 'light' } });
  const after = users.findById(db, u.id)!;
  expect(after.displayName).toBe('Renamed');
  expect(after.settings.theme).toBe('light');
});
