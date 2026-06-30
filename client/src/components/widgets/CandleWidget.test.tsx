import { render } from '@testing-library/react';
import { test, expect, vi, beforeEach } from 'vitest';

const hoisted = vi.hoisted(() => {
  const series: { type: unknown; setData: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn> }[] = [];
  const addSeries = vi.fn((type: unknown) => {
    const s = { type, setData: vi.fn(), update: vi.fn() };
    series.push(s);
    return s;
  });
  return { series, addSeries };
});

vi.mock('lightweight-charts', () => ({
  createChart: vi.fn(() => ({
    addSeries: hoisted.addSeries,
    removeSeries: vi.fn(),
    timeScale: () => ({ fitContent: vi.fn() }),
    remove: vi.fn(),
    applyOptions: vi.fn(),
  })),
  CandlestickSeries: 'CandlestickSeries',
  LineSeries: 'LineSeries',
  ColorType: { Solid: 'solid' },
}));

import { CandleWidget } from './CandleWidget';
import { createWidgetStore } from '../../stores/WidgetStore';

const k = (t: number, c: number) => ({ t, o: c, h: c, l: c, c, v: 0 });

beforeEach(() => {
  hoisted.series.length = 0;
  hoisted.addSeries.mockClear();
});

test('single symbol → candlestick series with OHLC data', () => {
  const w = createWidgetStore({ id: 'w', type: 'candle', symbols: ['AAPL'], config: {} });
  w.setHistory('AAPL', [{ t: 1, o: 1, h: 2, l: 0.5, c: 1.5, v: 9 }]);
  render(<CandleWidget widget={w} />);
  const candle = hoisted.series.find((s) => s.type === 'CandlestickSeries');
  expect(candle).toBeTruthy();
  expect(candle!.setData).toHaveBeenCalledWith([{ time: 1, open: 1, high: 2, low: 0.5, close: 1.5 }]);
});

test('single symbol → a tick folds into the last candle', () => {
  const w = createWidgetStore({ id: 'w', type: 'candle', symbols: ['AAPL'], config: {} });
  w.setHistory('AAPL', [{ t: 1, o: 1, h: 2, l: 0.5, c: 1.5, v: 9 }]);
  render(<CandleWidget widget={w} />);
  w.applyTick({ symbol: 'AAPL', price: 3, t: 2 });
  const candle = hoisted.series.find((s) => s.type === 'CandlestickSeries')!;
  expect(candle.update).toHaveBeenCalledWith(expect.objectContaining({ time: 1, high: 3, close: 3 }));
});

test('multiple symbols → one normalized %-line per symbol', () => {
  const w = createWidgetStore({ id: 'w', type: 'candle', symbols: ['AAPL', 'TSLA'], config: {} });
  w.setHistory('AAPL', [k(1, 100), k(2, 110)]);
  w.setHistory('TSLA', [k(1, 200), k(2, 180)]);
  render(<CandleWidget widget={w} />);
  const lines = hoisted.series.filter((s) => s.type === 'LineSeries');
  expect(lines).toHaveLength(2);
  const aapl = lines[0].setData.mock.calls[0][0] as { time: number; value: number }[];
  expect(aapl[0]).toEqual({ time: 1, value: 0 });
  expect(aapl[1].time).toBe(2);
  expect(aapl[1].value).toBeCloseTo(10);
  const tsla = lines[1].setData.mock.calls[0][0] as { time: number; value: number }[];
  expect(tsla[1].value).toBeCloseTo(-10);
});

test('multiple symbols → a tick updates that symbol normalized line point', () => {
  const w = createWidgetStore({ id: 'w', type: 'candle', symbols: ['AAPL', 'TSLA'], config: {} });
  w.setHistory('AAPL', [k(1, 100)]);
  w.setHistory('TSLA', [k(1, 200)]);
  render(<CandleWidget widget={w} />);
  w.applyTick({ symbol: 'AAPL', price: 120, t: 2 });
  const aaplLine = hoisted.series.filter((s) => s.type === 'LineSeries')[0];
  const call = aaplLine.update.mock.calls[0][0] as { time: number; value: number };
  expect(call.time).toBe(1);
  expect(call.value).toBeCloseTo(20);
});
