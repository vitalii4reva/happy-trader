import { test, expect, vi, afterEach } from 'vitest';
import { systemTheme, applyTheme, chartTheme } from './theme';

afterEach(() => {
  document.documentElement.classList.remove('dark');
  vi.unstubAllGlobals();
});

test('applyTheme toggles the dark class on <html>', () => {
  applyTheme('dark');
  expect(document.documentElement.classList.contains('dark')).toBe(true);
  applyTheme('light');
  expect(document.documentElement.classList.contains('dark')).toBe(false);
});

test('systemTheme reflects prefers-color-scheme', () => {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('dark') }));
  expect(systemTheme()).toBe('dark');
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  expect(systemTheme()).toBe('light');
});

test('chartTheme differs between light and dark', () => {
  expect(chartTheme('dark').bg).not.toBe(chartTheme('light').bg);
});
