import { render, screen, fireEvent } from '@testing-library/react';
import { test, expect, vi } from 'vitest';
import { Login } from './Login';
import type { AuthStore } from '../stores/AuthStore';

function fakeAuth(): AuthStore {
  return { login: vi.fn(), error: null } as unknown as AuthStore;
}

test('login form is pre-filled with demo / demo', () => {
  render(<Login auth={fakeAuth()} />);
  expect((screen.getByLabelText(/username/i) as HTMLInputElement).value).toBe('demo');
  expect((screen.getByLabelText(/password/i) as HTMLInputElement).value).toBe('demo');
});

test('shows the demo credentials hint', () => {
  render(<Login auth={fakeAuth()} />);
  expect(screen.getByText(/demo \/ demo/i)).toBeInTheDocument();
});

test('submitting calls auth.login with the credentials', () => {
  const auth = fakeAuth();
  render(<Login auth={auth} />);
  fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
  expect(auth.login).toHaveBeenCalledWith('demo', 'demo');
});
