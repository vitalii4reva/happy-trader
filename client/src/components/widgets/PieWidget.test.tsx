import { render, screen } from '@testing-library/react';
import { test, expect, vi } from 'vitest';

vi.mock('react-chartjs-2', () => ({
  Pie: ({ data }: { data: { labels: string[]; datasets: { data: number[]; backgroundColor: string[] }[] } }) => (
    <div
      data-testid="pie"
      data-labels={JSON.stringify(data.labels)}
      data-values={JSON.stringify(data.datasets[0].data)}
      data-colors={JSON.stringify(data.datasets[0].backgroundColor)}
    />
  ),
}));

import { PieWidget } from './PieWidget';
import { createWidgetStore } from '../../stores/WidgetStore';

test('feeds price-share weights (summing to 100) to the pie chart', () => {
  const w = createWidgetStore({ id: 'w', type: 'pie', symbols: ['AAPL', 'TSLA'], config: {} });
  w.applyTick({ symbol: 'AAPL', price: 75, t: 1 });
  w.applyTick({ symbol: 'TSLA', price: 25, t: 1 });
  render(<PieWidget widget={w} />);
  const el = screen.getByTestId('pie');
  expect(JSON.parse(el.getAttribute('data-labels')!)).toEqual(['AAPL', 'TSLA']);
  expect(JSON.parse(el.getAttribute('data-values')!)).toEqual([75, 25]);
  const colors = JSON.parse(el.getAttribute('data-colors')!) as string[];
  expect(colors[0]).not.toBe(colors[1]); // per-symbol colours
});
