import { randomUUID } from 'node:crypto';
import type { DB } from './connection';
import type { Widget, WidgetType } from 'shared';

interface RawWidget {
  id: string;
  type: string;
  symbols: string;
  config: string;
}

function mapRow(r: RawWidget): Widget {
  return {
    id: r.id,
    type: r.type as WidgetType,
    symbols: JSON.parse(r.symbols) as string[],
    config: JSON.parse(r.config) as Record<string, unknown>,
  };
}

export function list(db: DB, userId: number): Widget[] {
  const rows = db
    .prepare('SELECT id, type, symbols, config FROM widgets WHERE user_id = ? ORDER BY created_at')
    .all(userId) as RawWidget[];
  return rows.map(mapRow);
}

export function create(
  db: DB,
  userId: number,
  input: { type: WidgetType; symbols: string[]; config: Record<string, unknown> },
): Widget {
  const id = randomUUID();
  db.prepare('INSERT INTO widgets (id, user_id, type, symbols, config) VALUES (?, ?, ?, ?, ?)').run(
    id,
    userId,
    input.type,
    JSON.stringify(input.symbols),
    JSON.stringify(input.config),
  );
  return { id, type: input.type, symbols: input.symbols, config: input.config };
}

/** Updates only the caller's own widget. Returns undefined if not found / not owned. */
export function update(
  db: DB,
  id: string,
  userId: number,
  patch: { symbols?: string[]; config?: Record<string, unknown> },
): Widget | undefined {
  const existing = db
    .prepare('SELECT id, type, symbols, config FROM widgets WHERE id = ? AND user_id = ?')
    .get(id, userId) as RawWidget | undefined;
  if (!existing) return undefined;
  const symbols = patch.symbols ?? (JSON.parse(existing.symbols) as string[]);
  const config = patch.config ?? (JSON.parse(existing.config) as Record<string, unknown>);
  db.prepare('UPDATE widgets SET symbols = ?, config = ? WHERE id = ? AND user_id = ?').run(
    JSON.stringify(symbols),
    JSON.stringify(config),
    id,
    userId,
  );
  return { id, type: existing.type as WidgetType, symbols, config };
}

/** Deletes only the caller's own widget. Returns true if a row was removed. */
export function remove(db: DB, id: string, userId: number): boolean {
  return db.prepare('DELETE FROM widgets WHERE id = ? AND user_id = ?').run(id, userId).changes > 0;
}
