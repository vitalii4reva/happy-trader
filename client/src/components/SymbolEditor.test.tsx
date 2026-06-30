import { render, screen, fireEvent } from '@testing-library/react';
import { test, expect, vi } from 'vitest';
import { SymbolEditor } from './SymbolEditor';
import type { SymbolMeta } from 'shared';

const SYMBOLS: SymbolMeta[] = [
  { symbol: 'AAPL', name: 'Apple' },
  { symbol: 'TSLA', name: 'Tesla' },
  { symbol: 'MSFT', name: 'Microsoft' },
];

test('toggling a symbol on then Save returns the expanded selection', () => {
  const onSave = vi.fn();
  render(
    <SymbolEditor symbols={['AAPL']} config={{}} allSymbols={SYMBOLS} onSave={onSave} onClose={vi.fn()} />,
  );
  fireEvent.click(screen.getByRole('button', { name: /TSLA/ }));
  fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
  const [symbols] = onSave.mock.calls[0];
  expect(symbols).toEqual(['AAPL', 'TSLA']);
});

test('assigns a distinct default colour per selected symbol', () => {
  const onSave = vi.fn();
  render(
    <SymbolEditor symbols={['AAPL', 'TSLA']} config={{}} allSymbols={SYMBOLS} onSave={onSave} onClose={vi.fn()} />,
  );
  fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
  const [, colors] = onSave.mock.calls[0];
  expect(colors.AAPL).toBeTruthy();
  expect(colors.TSLA).toBeTruthy();
  expect(colors.AAPL).not.toBe(colors.TSLA);
});

test('toggling a selected symbol off removes it', () => {
  const onSave = vi.fn();
  render(
    <SymbolEditor symbols={['AAPL', 'TSLA']} config={{}} allSymbols={SYMBOLS} onSave={onSave} onClose={vi.fn()} />,
  );
  fireEvent.click(screen.getByRole('button', { name: /AAPL/ }));
  fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
  const [symbols] = onSave.mock.calls[0];
  expect(symbols).toEqual(['TSLA']);
});

test('lets you change a symbol colour before saving', () => {
  const onSave = vi.fn();
  render(
    <SymbolEditor symbols={['AAPL']} config={{}} allSymbols={SYMBOLS} onSave={onSave} onClose={vi.fn()} />,
  );
  fireEvent.change(screen.getByLabelText(/colour for AAPL/i), { target: { value: '#123456' } });
  fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
  const [, colors] = onSave.mock.calls[0];
  expect(colors.AAPL).toBe('#123456');
});
