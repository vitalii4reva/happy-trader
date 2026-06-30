import type { DB } from './connection';
import type { UserSettings } from 'shared';

/** Internal user row including the password hash (never sent to the client). */
export interface UserRow {
  id: number;
  username: string;
  passwordHash: string;
  displayName: string;
  settings: UserSettings;
}

interface RawUser {
  id: number;
  username: string;
  password_hash: string;
  display_name: string;
  settings: string;
}

function mapRow(r: RawUser): UserRow {
  return {
    id: r.id,
    username: r.username,
    passwordHash: r.password_hash,
    displayName: r.display_name,
    settings: JSON.parse(r.settings) as UserSettings,
  };
}

export function findByUsername(db: DB, username: string): UserRow | undefined {
  const r = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as RawUser | undefined;
  return r ? mapRow(r) : undefined;
}

export function findById(db: DB, id: number): UserRow | undefined {
  const r = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as RawUser | undefined;
  return r ? mapRow(r) : undefined;
}

export function update(
  db: DB,
  id: number,
  patch: { displayName?: string; settings?: UserSettings },
): void {
  if (patch.displayName !== undefined) {
    db.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(patch.displayName, id);
  }
  if (patch.settings !== undefined) {
    db.prepare('UPDATE users SET settings = ? WHERE id = ?').run(JSON.stringify(patch.settings), id);
  }
}
