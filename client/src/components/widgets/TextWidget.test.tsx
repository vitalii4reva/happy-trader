import { render, screen, fireEvent } from '@testing-library/react';
import { test, expect, vi } from 'vitest';
import { TextWidget } from './TextWidget';
import { createWidgetStore } from '../../stores/WidgetStore';

const textStore = (content: string) =>
  createWidgetStore({ id: 'w', type: 'text', symbols: [], config: { content } });

test('shows the existing note content', () => {
  render(<TextWidget widget={textStore('hold the line')} onSave={vi.fn()} />);
  expect(screen.getByText('hold the line')).toBeInTheDocument();
});

test('edit → type → save calls onSave with the new content', () => {
  const onSave = vi.fn();
  render(<TextWidget widget={textStore('old')} onSave={onSave} />);
  fireEvent.click(screen.getByRole('button', { name: /edit/i }));
  fireEvent.change(screen.getByLabelText(/notes/i), { target: { value: 'new plan' } });
  fireEvent.click(screen.getByRole('button', { name: /save/i }));
  expect(onSave).toHaveBeenCalledWith('new plan');
});

test('cancel discards the edit without calling onSave', () => {
  const onSave = vi.fn();
  render(<TextWidget widget={textStore('keep')} onSave={onSave} />);
  fireEvent.click(screen.getByRole('button', { name: /edit/i }));
  fireEvent.change(screen.getByLabelText(/notes/i), { target: { value: 'changed' } });
  fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
  expect(onSave).not.toHaveBeenCalled();
  expect(screen.getByText('keep')).toBeInTheDocument();
});
