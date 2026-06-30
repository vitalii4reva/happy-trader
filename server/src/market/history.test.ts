import { test, expect } from 'vitest';
import { synthHistory, fetchHistory } from './history';

const T = 1_700_000_000_000; // fixed end time → fully deterministic

test('synthHistory is deterministic for a symbol + endTime', () => {
  expect(synthHistory('AAPL', T)).toEqual(synthHistory('AAPL', T));
});

test('synthHistory produces valid candles (h>=max(o,c), l<=min(o,c), c>0)', () => {
  const candles = synthHistory('TSLA', T);
  expect(candles.length).toBeGreaterThan(0);
  for (const c of candles) {
    expect(c.h).toBeGreaterThanOrEqual(Math.max(c.o, c.c));
    expect(c.l).toBeLessThanOrEqual(Math.min(c.o, c.c));
    expect(c.c).toBeGreaterThan(0);
  }
});

test('different symbols produce different series', () => {
  expect(synthHistory('AAPL', T)[0].c).not.toBe(synthHistory('TSLA', T)[0].c);
});

test('fetchHistory short-circuits to synthetic when MARKET_SYNTHETIC=1 (offline/deterministic E2E)', async () => {
  const prev = process.env.MARKET_SYNTHETIC;
  process.env.MARKET_SYNTHETIC = '1';
  try {
    const got = await fetchHistory('AAPL');
    const synth = synthHistory('AAPL');
    // prices are seeded by symbol only (time-independent) → identical without any network call
    expect(got.map((c) => c.c)).toEqual(synth.map((c) => c.c));
  } finally {
    if (prev === undefined) delete process.env.MARKET_SYNTHETIC;
    else process.env.MARKET_SYNTHETIC = prev;
  }
});
