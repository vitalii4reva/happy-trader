import { Router } from 'express';
import { z } from 'zod';
import { THEME_NAMES, type ThemeName, type User } from 'shared';
import { getDb } from '../db/connection';
import * as users from '../db/users.repo';
import type { UserRow } from '../db/users.repo';

const settingsSchema = z.object({
  theme: z.enum(THEME_NAMES as unknown as [ThemeName, ...ThemeName[]]),
});

const profileSchema = z.object({
  displayName: z.string().trim().min(1).max(60),
});

function toPublicUser(row: UserRow): User {
  return {
    id: row.id,
    username: row.username,
    displayName: row.displayName,
    settings: row.settings,
  };
}

export const settingsRouter = Router();

settingsRouter.patch('/', (req, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'invalid input' });
    return;
  }
  const db = getDb();
  const row = users.findById(db, req.user!.uid);
  if (!row) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }
  const settings = { ...row.settings, theme: parsed.data.theme };
  users.update(db, req.user!.uid, { settings });
  res.json(toPublicUser({ ...row, settings }));
});

export const profileRouter = Router();

profileRouter.patch('/', (req, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'invalid input' });
    return;
  }
  const db = getDb();
  const row = users.findById(db, req.user!.uid);
  if (!row) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }
  users.update(db, req.user!.uid, { displayName: parsed.data.displayName });
  res.json(toPublicUser({ ...row, displayName: parsed.data.displayName }));
});
