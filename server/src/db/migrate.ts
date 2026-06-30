import argon2 from 'argon2';
import type { DB } from './connection';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  display_name  TEXT NOT NULL,
  settings      TEXT NOT NULL DEFAULT '{}',
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS widgets (
  id         TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type       TEXT NOT NULL,
  symbols    TEXT NOT NULL DEFAULT '[]',
  config     TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS dashboard_layout (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  layout  TEXT NOT NULL
);
`;

const DEMO_USERNAME = 'demo';
const DEMO_PASSWORD = 'demo';

/** Idempotent: creates tables if missing and seeds the demo user once. */
export async function migrate(db: DB): Promise<void> {
  db.exec(SCHEMA);
  await seedDemoUser(db);
}

async function seedDemoUser(db: DB): Promise<void> {
  const existing = db.prepare('SELECT 1 FROM users WHERE username = ?').get(DEMO_USERNAME);
  if (existing) return;
  const passwordHash = await argon2.hash(DEMO_PASSWORD);
  db.prepare(
    'INSERT INTO users (username, password_hash, display_name, settings) VALUES (?, ?, ?, ?)',
  ).run(DEMO_USERNAME, passwordHash, 'Demo Trader', JSON.stringify({}));
}
