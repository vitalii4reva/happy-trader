import { Router } from 'express';
import { z } from 'zod';
import type { User } from 'shared';
import { getDb } from '../db/connection';
import * as users from '../db/users.repo';
import type { UserRow } from '../db/users.repo';
import { verifyPassword } from '../auth/password';
import { signToken } from '../auth/jwt';
import { requireAuth, AUTH_COOKIE } from '../auth/middleware';

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function toPublicUser(row: UserRow): User {
  return {
    id: row.id,
    username: row.username,
    displayName: row.displayName,
    settings: row.settings,
  };
}

export const authRouter = Router();

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'invalid input' });
    return;
  }
  const row = users.findByUsername(getDb(), parsed.data.username);
  if (!row || !(await verifyPassword(row.passwordHash, parsed.data.password))) {
    res.status(401).json({ error: 'invalid credentials' });
    return;
  }
  const token = signToken({ uid: row.id, username: row.username });
  res.cookie(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: COOKIE_MAX_AGE_MS,
  });
  res.json(toPublicUser(row));
});

authRouter.post('/logout', (_req, res) => {
  res.clearCookie(AUTH_COOKIE);
  res.status(204).end();
});

authRouter.get('/me', requireAuth, (req, res) => {
  const row = users.findById(getDb(), req.user!.uid);
  if (!row) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }
  res.json(toPublicUser(row));
});
