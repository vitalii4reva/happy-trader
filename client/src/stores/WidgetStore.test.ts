import { test, expect } from 'vitest';
import { createWidgetStore } from './WidgetStore';

test('applyTick updates the price for a symbol', () => {
  const w = createWidgetStore({ id: 'w1', type: 'datagrid', symbols: ['AAPL'], config: {} });
  w.applyTick({ symbol: 'AAPL', price: 123, t: 1 });
  expect(w.prices.get('AAPL')).toBe(123);
});

test('setHistory stores candles per symbol', () => {
  const w = createWidgetStore({ id: 'w1', type: 'candle', symbols: ['AAPL'], config: {} });
  w.setHistory('AAPL', [{ t: 1, o: 1, h: 2, l: 0.5, c: 1.5, v: 10 }]);
  expect(w.histories.get('AAPL')).toHaveLength(1);
});

test('starts loading; setLoading + setError flip state', () => {
  const w = createWidgetStore({ id: 'w1', type: 'bar', symbols: [], config: {} });
  expect(w.loading).toBe(true);
  w.setLoading(false);
  w.setError('boom');
  expect(w.loading).toBe(false);
  expect(w.error).toBe('boom');
});

test('setConfig + setSymbols mutate observably', () => {
  const w = createWidgetStore({ id: 'w1', type: 'text', symbols: [], config: { content: 'hi' } });
  w.setConfig({ content: 'bye' });
  expect(w.config.content).toBe('bye');
  w.setSymbols(['AAPL', 'TSLA']);
  expect(w.symbols).toEqual(['AAPL', 'TSLA']);
});
