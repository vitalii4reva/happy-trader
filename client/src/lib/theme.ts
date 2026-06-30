import type { ThemeName } from 'shared';

/** The OS colour preference, used as the default before the user picks one. */
export function systemTheme(): ThemeName {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

/** Apply a theme by toggling the `.dark` class on <html> (swaps the CSS-var tokens). */
export function applyTheme(theme: ThemeName): void {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
}

/** Canvas charts (lightweight-charts / Chart.js) can't read CSS vars — give them hex. */
export function chartTheme(theme: ThemeName): { bg: string; text: string; grid: string; border: string } {
  return theme === 'dark'
    ? { bg: '#0a0a0a', text: '#a3a3a3', grid: '#222222', border: '#333333' }
    : { bg: '#ffffff', text: '#525252', grid: '#e5e5e5', border: '#d4d4d4' };
}
