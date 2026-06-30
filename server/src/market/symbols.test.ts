import { test, expect } from 'vitest';
import { SYMBOLS, isKnownSymbol } from './symbols';

test('the pool has exactly 10 symbols', () => {
  expect(SYMBOLS).toHaveLength(10);
});

test('each symbol has a symbol + display name', () => {
  for (const s of SYMBOLS) {
    expect(s.symbol).toBeTruthy();
    expect(s.name).toBeTruthy();
  }
});

test('isKnownSymbol accepts pool members and rejects others', () => {
  expect(isKnownSymbol('AAPL')).toBe(true);
  expect(isKnownSymbol('FAKE')).toBe(false);
});
