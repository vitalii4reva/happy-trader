import { test, expect } from 'vitest';
import { SYMBOL_PALETTE, widgetColors, assignColors } from './symbolColors';

test('widgetColors reads a valid colour map, else empty', () => {
  expect(widgetColors({ colors: { AAPL: '#f00' } })).toEqual({ AAPL: '#f00' });
  expect(widgetColors({})).toEqual({});
  expect(widgetColors({ colors: 'bad' })).toEqual({});
  expect(widgetColors({ colors: ['x'] })).toEqual({});
});

test('assignColors gives each symbol a distinct default from the palette', () => {
  const c = assignColors(['AAPL', 'TSLA', 'NVDA']);
  expect(c.AAPL).toBe(SYMBOL_PALETTE[0]);
  expect(c.TSLA).toBe(SYMBOL_PALETTE[1]);
  expect(c.NVDA).toBe(SYMBOL_PALETTE[2]);
});

test('assignColors keeps existing custom colours and fills new ones distinctly', () => {
  const c = assignColors(['AAPL', 'TSLA'], { AAPL: '#123456' });
  expect(c.AAPL).toBe('#123456'); // custom kept
  expect(c.TSLA).toBe(SYMBOL_PALETTE[0]); // first palette colour (custom not in palette)
  expect(c.TSLA).not.toBe(c.AAPL);
});

test('assignColors drops colours for symbols no longer present', () => {
  const c = assignColors(['AAPL'], { AAPL: '#111', TSLA: '#222' });
  expect(c).toEqual({ AAPL: '#111' });
});

test('assignColors handles the empty case', () => {
  expect(assignColors([])).toEqual({});
});
