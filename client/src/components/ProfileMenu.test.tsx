import { render, screen, fireEvent } from '@testing-library/react';
import { test, expect, vi, beforeEach } from 'vitest';

const auth = vi.hoisted(() => ({
  user: { id: 1, username: 'demo', displayName: 'Demo Trader', settings: {} },
  theme: 'light',
  setDisplayName: vi.fn(),
  setTheme: vi.fn(),
  logout: vi.fn(),
}));

vi.mock('../stores', () => ({ authStore: auth }));

import { ProfileMenu } from './ProfileMenu';

beforeEach(() => {
  auth.setDisplayName.mockClear();
  auth.setTheme.mockClear();
  auth.logout.mockClear();
});

const openMenu = () => fireEvent.click(screen.getByRole('button', { name: /profile menu/i }));

test('avatar shows initials; opening reveals name + username', () => {
  render(<ProfileMenu />);
  expect(screen.getByRole('button', { name: /profile menu/i })).toHaveTextContent('DT');
  openMenu();
  expect(screen.getByText('Demo Trader')).toBeInTheDocument();
  expect(screen.getByText('@demo')).toBeInTheDocument();
});

test('editing the name calls setDisplayName', () => {
  render(<ProfileMenu />);
  openMenu();
  fireEvent.click(screen.getByRole('button', { name: /edit/i }));
  fireEvent.change(screen.getByLabelText(/display name/i), { target: { value: 'Ada Lovelace' } });
  fireEvent.click(screen.getByRole('button', { name: /save/i }));
  expect(auth.setDisplayName).toHaveBeenCalledWith('Ada Lovelace');
});

test('the theme buttons call setTheme', () => {
  render(<ProfileMenu />);
  openMenu();
  fireEvent.click(screen.getByRole('button', { name: /^dark$/i }));
  expect(auth.setTheme).toHaveBeenCalledWith('dark');
});

test('sign out calls logout', () => {
  render(<ProfileMenu />);
  openMenu();
  fireEvent.click(screen.getByRole('button', { name: /sign out/i }));
  expect(auth.logout).toHaveBeenCalledOnce();
});
