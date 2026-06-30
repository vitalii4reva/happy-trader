import { render, screen } from '@testing-library/react';
import { test, expect } from 'vitest';
import { DataGridWidget } from './DataGridWidget';
import { createWidgetStore } from '../../stores/WidgetStore';

const flat = (c: number) => ({ t: 1, o: c, h: c, l: c, c, v: 0 });

test('renders a row per symbol with live price and % change', () => {
  const w = createWidgetStore({ id: 'w', type: 'datagrid', symbols: ['AAPL', 'TSLA'], config: {} });
  w.setHistory('AAPL', [flat(100)]);
  w.applyTick({ symbol: 'AAPL', price: 110, t: 2 });
  render(<DataGridWidget widget={w} />);
  expect(screen.getByText('AAPL')).toBeInTheDocument();
  expect(screen.getByText('110.00')).toBeInTheDocument();
  expect(screen.getByText(/▲\s*10\.00%/)).toBeInTheDocument();
  expect(screen.getByText('TSLA')).toBeInTheDocument(); // no data yet → dash
});

test('shows a down arrow for negative change', () => {
  const w = createWidgetStore({ id: 'w', type: 'datagrid', symbols: ['AAPL'], config: {} });
  w.setHistory('AAPL', [flat(100)]);
  w.applyTick({ symbol: 'AAPL', price: 95, t: 2 });
  render(<DataGridWidget widget={w} />);
  expect(screen.getByText(/▼\s*5\.00%/)).toBeInTheDocument();
});
