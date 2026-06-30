import { test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { HeaderClock } from './HeaderClock';

test('renders a HH:MM:SS.mmm time with an accessible label', () => {
  render(<HeaderClock />);
  const el = screen.getByLabelText('Current time');
  expect(el.textContent).toMatch(/^\d{2}:\d{2}:\d{2}\.\d{3}$/);
});
