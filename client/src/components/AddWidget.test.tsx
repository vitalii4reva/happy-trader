import { render, screen, fireEvent } from '@testing-library/react';
import { test, expect, vi } from 'vitest';
import { AddWidget } from './AddWidget';
import type { SymbolMeta } from 'shared';

const SYMBOLS: SymbolMeta[] = [
  { symbol: 'AAPL', name: 'Apple' },
  { symbol: 'TSLA', name: 'Tesla' },
];

test('Add is disabled until a symbol is picked for a symbol widget', () => {
  render(<AddWidget symbols={SYMBOLS} onAdd={vi.fn()} onClose={vi.fn()} />);
  expect(screen.getByRole('button', { name: /^add$/i })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'AAPL' }));
  expect(screen.getByRole('button', { name: /^add$/i })).toBeEnabled();
});

test('adds the default candle widget with the chosen symbol', () => {
  const onAdd = vi.fn();
  render(<AddWidget symbols={SYMBOLS} onAdd={onAdd} onClose={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: 'AAPL' }));
  fireEvent.click(screen.getByRole('button', { name: /^add$/i }));
  expect(onAdd).toHaveBeenCalledWith('candle', ['AAPL']);
});

test('text widget needs no symbols — Add enabled, no symbol chips shown', () => {
  const onAdd = vi.fn();
  render(<AddWidget symbols={SYMBOLS} onAdd={onAdd} onClose={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: /trade notes/i }));
  expect(screen.queryByRole('button', { name: 'AAPL' })).not.toBeInTheDocument();
  const add = screen.getByRole('button', { name: /^add$/i });
  expect(add).toBeEnabled();
  fireEvent.click(add);
  expect(onAdd).toHaveBeenCalledWith('text', []);
});

test('Cancel closes the modal', () => {
  const onClose = vi.fn();
  render(<AddWidget symbols={SYMBOLS} onAdd={vi.fn()} onClose={onClose} />);
  fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
  expect(onClose).toHaveBeenCalledOnce();
});
