import { render } from '@testing-library/react';
import { test, expect } from 'vitest';
import App from './App';

// App is now auth-gated (init() → /auth/me). Without a backend it resolves to the
// login screen; here we just assert it mounts without crashing. Full flow → E2E (Phase 9).
test('App mounts without crashing', () => {
  const { container } = render(<App />);
  expect(container).toBeTruthy();
});
