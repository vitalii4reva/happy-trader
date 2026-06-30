import { test, expect } from 'vitest';
import type { Candle } from 'shared';
import {
  toCandlestickData,
  toNormalizedLine,
  baseline,
  changePct,
  symbolRows,
  pieWeights,
  formatPrice,
} from './widgetData';

const candle = (t: number, c: number): Candle => ({ t, o: c, h: c, l: c, c, v: 0 });

test('toCandlestickData maps t/o/h/l/c to lightweight-charts shape', () => {
  const out = toCandlestickData([{ t: 100, o: 1, h: 3, l: 0.5, c: 2, v: 9 }]);
  expect(out).toEqual([{ time: 100, open: 1, high: 3, low: 0.5, close: 2 }]);
});

test('toNormalizedLine rebases each point to % from the first close', () => {
  const out = toNormalizedLine([candle(1, 100), candle(2, 110), candle(3, 90)]);
  expect(out[0]).toEqual({ time: 1, value: 0 });
  expect(out[1].value).toBeCloseTo(10);
  expect(out[2].value).toBeCloseTo(-10);
});

test('toNormalizedLine handles empty', () => {
  expect(toNormalizedLine([])).toEqual([]);
});

test('baseline returns the last close, or undefined for empty', () => {
  expect(baseline([candle(1, 10), candle(2, 12)])).toBe(12);
  expect(baseline([])).toBeUndefined();
  expect(baseline(undefined)).toBeUndefined();
});

test('changePct computes percent vs baseline, 0 on missing/zero', () => {
  expect(changePct(110, 100)).toBeCloseTo(10);
  expect(changePct(90, 100)).toBeCloseTo(-10);
  expect(changePct(undefined, 100)).toBe(0);
  expect(changePct(100, undefined)).toBe(0);
  expect(changePct(100, 0)).toBe(0);
});

test('symbolRows builds price + baseline + change per symbol', () => {
  const prices = new Map([['AAPL', 110]]);
  const histories = new Map([['AAPL', [candle(1, 100)]]]);
  const rows = symbolRows(['AAPL', 'TSLA'], prices, histories);
  expect(rows[0]).toMatchObject({ symbol: 'AAPL', price: 110, prevClose: 100 });
  expect(rows[0].changePct).toBeCloseTo(10);
  expect(rows[1]).toMatchObject({ symbol: 'TSLA', price: undefined, prevClose: undefined, changePct: 0 });
});

test('pieWeights are price shares summing to ~100', () => {
  const rows = symbolRows(
    ['AAPL', 'TSLA'],
    new Map([
      ['AAPL', 75],
      ['TSLA', 25],
    ]),
    new Map(),
  );
  const w = pieWeights(rows);
  expect(w).toEqual([
    { symbol: 'AAPL', pct: 75 },
    { symbol: 'TSLA', pct: 25 },
  ]);
});

test('pieWeights returns zeros when no values are known', () => {
  const rows = symbolRows(['AAPL'], new Map(), new Map());
  expect(pieWeights(rows)).toEqual([{ symbol: 'AAPL', pct: 0 }]);
});

test('formatPrice shows 2 decimals or an em-dash', () => {
  expect(formatPrice(281.7)).toBe('281.70');
  expect(formatPrice(undefined)).toBe('—');
});
