import { render, screen, fireEvent } from '@testing-library/react';
import { test, expect, vi } from 'vitest';
import { EmptyState } from './EmptyState';

test('renders all three CTAs and fires their callbacks', () => {
  const onAdd = vi.fn();
  const onDemo = vi.fn();
  const onBigDemo = vi.fn();
  render(<EmptyState onAdd={onAdd} onDemo={onDemo} onBigDemo={onBigDemo} />);
  fireEvent.click(screen.getByRole('button', { name: /add widget/i }));
  fireEvent.click(screen.getByRole('button', { name: /^load demo layout$/i }));
  fireEvent.click(screen.getByRole('button', { name: /20-widget demo/i }));
  expect(onAdd).toHaveBeenCalledOnce();
  expect(onDemo).toHaveBeenCalledOnce();
  expect(onBigDemo).toHaveBeenCalledOnce();
});
