import jwt from 'jsonwebtoken';

export interface TokenPayload {
  uid: number;
  username: string;
}

const SECRET = process.env.JWT_SECRET ?? 'dev-insecure-secret-change-me';
const EXPIRES_IN = '7d';

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, SECRET, { expiresIn: EXPIRES_IN });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, SECRET) as Record<string, unknown>;
    if (typeof decoded.uid === 'number' && typeof decoded.username === 'string') {
      return { uid: decoded.uid, username: decoded.username };
    }
    return null;
  } catch {
    return null;
  }
}
