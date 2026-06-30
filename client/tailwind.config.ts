import type { Config } from 'tailwindcss';

// Semantic colour tokens map to CSS vars (defined per-theme in index.css), so the
// whole UI flips light/dark by toggling the `.dark` class on <html>.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        surface: 'var(--c-surface)',
        panel: 'var(--c-panel)',
        elevated: 'var(--c-elevated)',
        hover: 'var(--c-hover)',
        ink: 'var(--c-ink)',
        subtle: 'var(--c-subtle)',
        muted: 'var(--c-muted)',
        faint: 'var(--c-faint)',
        line: 'var(--c-line)',
        accent: 'var(--c-accent)',
        'accent-hover': 'var(--c-accent-hover)',
        up: 'var(--c-up)',
        down: 'var(--c-down)',
      },
    },
  },
  plugins: [],
} satisfies Config;
