import { render, screen, fireEvent } from '@testing-library/react';
import { test, expect, vi } from 'vitest';

// Stub the chart libs so importing the chart widgets stays canvas-free.
vi.mock('lightweight-charts', () => ({
  createChart: () => ({
    addSeries: () => ({ setData: vi.fn(), update: vi.fn() }),
    timeScale: () => ({ fitContent: vi.fn() }),
    remove: vi.fn(),
  }),
  CandlestickSeries: 'CandlestickSeries',
  ColorType: { Solid: 'solid' },
}));
vi.mock('react-chartjs-2', () => ({ Bar: () => <div />, Pie: () => <div /> }));

import { WidgetFrame } from './WidgetFrame';
import { createWidgetStore } from '../../stores/WidgetStore';

const noop = () => {};

test('shows a loading state while history loads', () => {
  const w = createWidgetStore({ id: 'w', type: 'datagrid', symbols: ['AAPL'], config: {} });
  render(<WidgetFrame widget={w} onRetry={noop} onSaveText={noop} />);
  expect(screen.getByText(/loading/i)).toBeInTheDocument();
});

test('shows error + Retry, and Retry fires onRetry', () => {
  const w = createWidgetStore({ id: 'w', type: 'datagrid', symbols: ['AAPL'], config: {} });
  w.setLoading(false);
  w.setError('Failed to load market data');
  const onRetry = vi.fn();
  render(<WidgetFrame widget={w} onRetry={onRetry} onSaveText={noop} />);
  expect(screen.getByText(/failed to load/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /retry/i }));
  expect(onRetry).toHaveBeenCalledOnce();
});

test('dispatches to the datagrid body when ready', () => {
  const w = createWidgetStore({ id: 'w', type: 'datagrid', symbols: ['AAPL'], config: {} });
  w.setLoading(false);
  render(<WidgetFrame widget={w} onRetry={noop} onSaveText={noop} />);
  expect(screen.getByText('AAPL')).toBeInTheDocument();
});

test('dispatches to the text body when ready', () => {
  const w = createWidgetStore({ id: 'w', type: 'text', symbols: [], config: { content: 'note' } });
  w.setLoading(false);
  render(<WidgetFrame widget={w} onRetry={noop} onSaveText={noop} />);
  expect(screen.getByText('note')).toBeInTheDocument();
});
