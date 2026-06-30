import { test, expect, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import type { IncomingMessage } from 'node:http';
import { requireAuth, verifyWsCookie, AUTH_COOKIE } from './middleware';
import { signToken } from './jwt';

function mockRes() {
  const res = {} as Response;
  res.status = vi.fn(() => res) as unknown as Response['status'];
  res.json = vi.fn(() => res) as unknown as Response['json'];
  return res;
}

test('requireAuth calls next and sets req.user for a valid cookie', () => {
  const token = signToken({ uid: 1, username: 'demo' });
  const req = { cookies: { [AUTH_COOKIE]: token } } as unknown as Request;
  const res = mockRes();
  const next = vi.fn() as NextFunction;
  requireAuth(req, res, next);
  expect(next).toHaveBeenCalled();
  expect(req.user).toEqual({ uid: 1, username: 'demo' });
});

test('requireAuth returns 401 without a cookie', () => {
  const req = { cookies: {} } as unknown as Request;
  const res = mockRes();
  const next = vi.fn() as NextFunction;
  requireAuth(req, res, next);
  expect(res.status).toHaveBeenCalledWith(401);
  expect(next).not.toHaveBeenCalled();
});

test('requireAuth returns 401 for an invalid token', () => {
  const req = { cookies: { [AUTH_COOKIE]: 'garbage' } } as unknown as Request;
  const res = mockRes();
  const next = vi.fn() as NextFunction;
  requireAuth(req, res, next);
  expect(res.status).toHaveBeenCalledWith(401);
});

test('verifyWsCookie extracts payload from a cookie header', () => {
  const token = signToken({ uid: 2, username: 'demo' });
  const req = { headers: { cookie: `foo=bar; ${AUTH_COOKIE}=${token}` } } as IncomingMessage;
  expect(verifyWsCookie(req)).toEqual({ uid: 2, username: 'demo' });
});

test('verifyWsCookie returns null without a cookie', () => {
  expect(verifyWsCookie({ headers: {} } as IncomingMessage)).toBeNull();
});
