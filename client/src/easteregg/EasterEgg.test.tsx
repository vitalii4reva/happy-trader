import { render, screen, fireEvent } from '@testing-library/react';
import { test, expect, vi } from 'vitest';
import EasterEgg from './EasterEgg';

test('opens on the light scene with the bait button', () => {
  render(<EasterEgg onClose={vi.fn()} />);
  expect(screen.getByRole('button', { name: /Join the Light Side/i })).toBeInTheDocument();
});

test('clicking the bait turns to the dark side', () => {
  // jsdom has no real audio — stub play() so the click handler doesn't reject loudly.
  vi.spyOn(window.HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
  render(<EasterEgg onClose={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: /Join the Light Side/i }));
  // The world starts turning: the root carries the dark-transition class.
  expect(document.querySelector('.eg-turning, .eg-dark')).toBeTruthy();
});
