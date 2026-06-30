import type { Request, Response, NextFunction } from 'express';
import type { IncomingMessage } from 'node:http';
import { verifyToken, type TokenPayload } from './jwt';

export const AUTH_COOKIE = 'token';

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

/** REST guard: 401 unless a valid auth cookie is present; otherwise attaches req.user. */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = req.cookies?.[AUTH_COOKIE] as string | undefined;
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }
  req.user = payload;
  next();
}

/** WS-handshake guard: parse the auth cookie from the raw upgrade request. */
export function verifyWsCookie(req: IncomingMessage): TokenPayload | null {
  const raw = req.headers.cookie;
  if (!raw) return null;
  const match = raw
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${AUTH_COOKIE}=`));
  if (!match) return null;
  const token = decodeURIComponent(match.slice(AUTH_COOKIE.length + 1));
  return verifyToken(token);
}
