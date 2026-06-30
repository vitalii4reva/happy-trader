import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

export type DB = Database.Database;

/** Opens a SQLite database with WAL + foreign keys on. `:memory:` for tests. */
export function createDb(file: string): DB {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  return db;
}

let singleton: DB | null = null;

/** Process-wide DB. Path from DB_PATH env, else ./data/happy-trader.db next to the build. */
export function getDb(): DB {
  if (!singleton) {
    const file = process.env.DB_PATH ?? path.resolve(import.meta.dirname, '../../data/happy-trader.db');
    singleton = createDb(file);
  }
  return singleton;
}

export function closeDb(): void {
  singleton?.close();
  singleton = null;
}
