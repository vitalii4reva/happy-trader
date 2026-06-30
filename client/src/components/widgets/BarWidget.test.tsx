import { render, screen } from '@testing-library/react';
import { test, expect, vi } from 'vitest';

vi.mock('react-chartjs-2', () => ({
  Bar: ({ data }: { data: { labels: string[]; datasets: { data: number[]; backgroundColor: string[] }[] } }) => (
    <div
      data-testid="bar"
      data-labels={JSON.stringify(data.labels)}
      data-values={JSON.stringify(data.datasets[0].data)}
      data-colors={JSON.stringify(data.datasets[0].backgroundColor)}
    />
  ),
}));

import { BarWidget } from './BarWidget';
import { createWidgetStore } from '../../stores/WidgetStore';

const flat = (c: number) => ({ t: 1, o: c, h: c, l: c, c, v: 0 });

test('feeds change% per symbol to the bar chart', () => {
  const w = createWidgetStore({ id: 'w', type: 'bar', symbols: ['AAPL', 'TSLA'], config: {} });
  w.setHistory('AAPL', [flat(100)]);
  w.applyTick({ symbol: 'AAPL', price: 110, t: 2 });
  w.setHistory('TSLA', [flat(200)]);
  w.applyTick({ symbol: 'TSLA', price: 180, t: 2 });
  render(<BarWidget widget={w} />);
  const el = screen.getByTestId('bar');
  expect(JSON.parse(el.getAttribute('data-labels')!)).toEqual(['AAPL', 'TSLA']);
  const vals = JSON.parse(el.getAttribute('data-values')!) as number[];
  expect(vals[0]).toBeCloseTo(10);
  expect(vals[1]).toBeCloseTo(-10);
});

test('colours each bar by its per-symbol colour (distinct)', () => {
  const w = createWidgetStore({ id: 'w', type: 'bar', symbols: ['AAPL', 'TSLA'], config: {} });
  render(<BarWidget widget={w} />);
  const colors = JSON.parse(screen.getByTestId('bar').getAttribute('data-colors')!) as string[];
  expect(colors).toHaveLength(2);
  expect(colors[0]).not.toBe(colors[1]);
});
