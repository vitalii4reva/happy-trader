import { test, expect, vi } from 'vitest';
import { MarketEngine } from './engine';

const fixedRng = (v: number) => () => v;

test('seed + lastPrice', () => {
  const e = new MarketEngine();
  e.seed({ AAPL: 100, TSLA: 200 });
  expect(e.lastPrice('AAPL')).toBe(100);
  expect(e.lastPrice('TSLA')).toBe(200);
});

test('step emits one tick per seeded symbol and updates price', () => {
  const e = new MarketEngine(fixedRng(1)); // rng=1 → +0.2%
  e.seed({ AAPL: 100 });
  const ticks = e.step(1000);
  expect(ticks).toHaveLength(1);
  expect(ticks[0]).toMatchObject({ symbol: 'AAPL', t: 1000 });
  expect(ticks[0].price).toBeCloseTo(100.2, 1);
  expect(e.lastPrice('AAPL')).toBeCloseTo(100.2, 1);
});

test('rng=0.5 keeps price flat (no drift)', () => {
  const e = new MarketEngine(fixedRng(0.5)); // (0.5-0.5)=0
  e.seed({ AAPL: 100 });
  e.step(1);
  expect(e.lastPrice('AAPL')).toBe(100);
});

test('onTick fires once per step with the whole batch; unsubscribe stops it', () => {
  const e = new MarketEngine(fixedRng(0.5));
  e.seed({ AAPL: 100, TSLA: 200 });
  const cb = vi.fn();
  const off = e.onTick(cb);
  e.step(1);
  expect(cb).toHaveBeenCalledTimes(1); // one batch, not one-per-symbol
  expect(cb).toHaveBeenCalledWith([
    expect.objectContaining({ symbol: 'AAPL' }),
    expect.objectContaining({ symbol: 'TSLA' }),
  ]);
  off();
  e.step(2);
  expect(cb).toHaveBeenCalledTimes(1);
});
