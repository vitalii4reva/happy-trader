import { render } from '@testing-library/react';
import { test, expect, beforeEach } from 'vitest';
import App from './App';

beforeEach(() => {
  // Disable the first-visit easter egg so this test stays focused on the app shell.
  try {
    localStorage.setItem('ht-darkside-seen', '1');
  } catch {
    /* some envs have no real Web Storage — the egg disables itself there anyway */
  }
});

// App is now auth-gated (init() → /auth/me). Without a backend it resolves to the
// login screen; here we just assert it mounts without crashing. Full flow → E2E (Phase 9).
test('App mounts without crashing', () => {
  const { container } = render(<App />);
  expect(container).toBeTruthy();
});
