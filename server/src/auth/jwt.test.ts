import { test, expect } from 'vitest';
import { signToken, verifyToken } from './jwt';

test('sign then verify round-trips the payload', () => {
  const token = signToken({ uid: 1, username: 'demo' });
  expect(verifyToken(token)).toEqual({ uid: 1, username: 'demo' });
});

test('verify returns null for a garbage token', () => {
  expect(verifyToken('not.a.jwt')).toBeNull();
});

test('verify returns null for a token signed with a different secret', () => {
  const foreign =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1aWQiOjEsInVzZXJuYW1lIjoiZGVtbyJ9.invalidsignaturehere';
  expect(verifyToken(foreign)).toBeNull();
});
