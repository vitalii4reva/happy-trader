import { test, expect } from 'vitest';
import { hashPassword, verifyPassword } from './password';

test('hash then verify succeeds for the correct password', async () => {
  const hash = await hashPassword('demo');
  expect(hash).not.toBe('demo'); // not plaintext
  expect(await verifyPassword(hash, 'demo')).toBe(true);
});

test('verify fails for a wrong password', async () => {
  const hash = await hashPassword('demo');
  expect(await verifyPassword(hash, 'wrong')).toBe(false);
});

test('verify fails gracefully on a malformed hash', async () => {
  expect(await verifyPassword('not-a-hash', 'demo')).toBe(false);
});
