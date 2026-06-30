import { test, expect } from 'vitest';
import { WIDGET_TYPES, type WidgetType } from './types';

test('exposes exactly 5 widget types', () => {
  expect(WIDGET_TYPES).toHaveLength(5);
});

test('includes text widget (required by acceptance criteria)', () => {
  expect(WIDGET_TYPES).toContain('text');
});

test('all chart types present', () => {
  const expected: WidgetType[] = ['candle', 'bar', 'pie', 'datagrid', 'text'];
  expect([...WIDGET_TYPES].sort()).toEqual([...expected].sort());
});
