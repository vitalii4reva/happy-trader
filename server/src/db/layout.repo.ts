import type { DB } from './connection';

/** Returns the saved react-mosaic tree for a user, or null if none. */
export function get(db: DB, userId: number): unknown {
  const r = db.prepare('SELECT layout FROM dashboard_layout WHERE user_id = ?').get(userId) as
    | { layout: string }
    | undefined;
  return r ? (JSON.parse(r.layout) as unknown) : null;
}

/** Upserts the user's layout tree. */
export function put(db: DB, userId: number, layoutTree: unknown): void {
  db.prepare(
    `INSERT INTO dashboard_layout (user_id, layout) VALUES (?, ?)
     ON CONFLICT(user_id) DO UPDATE SET layout = excluded.layout`,
  ).run(userId, JSON.stringify(layoutTree));
}
