import { test, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../api/client', () => ({
  apiFetch: vi.fn(() => Promise.resolve({})),
  ApiError: class ApiError extends Error {},
}));

import { apiFetch } from '../api/client';
import { createAuthStore } from './AuthStore';

const mockApi = apiFetch as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
  mockApi.mockReset();
  mockApi.mockResolvedValue({});
});

afterEach(() => {
  document.documentElement.classList.remove('dark');
  vi.unstubAllGlobals();
});

test('theme falls back to the OS preference when no user is loaded', () => {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('dark') }));
  const store = createAuthStore();
  expect(store.theme).toBe('dark');
});

test('setTheme updates the user theme, applies the class, and PATCHes /settings', async () => {
  mockApi.mockImplementation((path: string) => {
    if (path === '/auth/login')
      return Promise.resolve({ id: 1, username: 'demo', displayName: 'Demo', settings: {} });
    return Promise.resolve({});
  });
  const store = createAuthStore();
  await store.login('demo', 'demo');
  await store.setTheme('dark');
  expect(store.theme).toBe('dark');
  expect(document.documentElement.classList.contains('dark')).toBe(true);
  expect(mockApi).toHaveBeenCalledWith('/settings', expect.objectContaining({ method: 'PATCH' }));
});

test('setDisplayName optimistically updates the user and PATCHes /profile', async () => {
  mockApi.mockImplementation((path: string) => {
    if (path === '/auth/login')
      return Promise.resolve({ id: 1, username: 'demo', displayName: 'Demo', settings: {} });
    return Promise.resolve({});
  });
  const store = createAuthStore();
  await store.login('demo', 'demo');
  await store.setDisplayName('Ada Lovelace');
  expect(store.user?.displayName).toBe('Ada Lovelace');
  expect(mockApi).toHaveBeenCalledWith('/profile', expect.objectContaining({ method: 'PATCH' }));
});
