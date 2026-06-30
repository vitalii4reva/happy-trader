import { makeAutoObservable, runInAction } from 'mobx';
import type { User, ThemeName } from 'shared';
import { apiFetch, ApiError } from '../api/client';
import { systemTheme, applyTheme } from '../lib/theme';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

export interface AuthStore {
  readonly user: User | null;
  readonly status: AuthStatus;
  readonly error: string | null;
  readonly theme: ThemeName;
  init(): Promise<void>;
  login(username: string, password: string): Promise<void>;
  logout(): Promise<void>;
  setTheme(theme: ThemeName): Promise<void>;
  setDisplayName(name: string): Promise<void>;
}

export function createAuthStore(): AuthStore {
  const store = makeAutoObservable({
    user: null as User | null,
    status: 'loading' as AuthStatus,
    error: null as string | null,

    /** Resolved theme: the user's saved choice, else the OS preference. */
    get theme(): ThemeName {
      return store.user?.settings.theme ?? systemTheme();
    },

    /** Restore session on app load (cookie → /auth/me), then apply the theme. */
    async init(): Promise<void> {
      try {
        const user = await apiFetch<User>('/auth/me');
        runInAction(() => {
          store.user = user;
          store.status = 'authenticated';
        });
      } catch {
        runInAction(() => {
          store.status = 'anonymous';
        });
      }
      applyTheme(store.theme);
    },

    async login(username: string, password: string): Promise<void> {
      store.error = null;
      try {
        const user = await apiFetch<User>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ username, password }),
        });
        runInAction(() => {
          store.user = user;
          store.status = 'authenticated';
        });
        applyTheme(store.theme);
      } catch (e) {
        runInAction(() => {
          store.error =
            e instanceof ApiError && e.status === 401
              ? 'Invalid username or password'
              : 'Sign-in failed. Please try again.';
        });
      }
    },

    async logout(): Promise<void> {
      await apiFetch('/auth/logout', { method: 'POST' }).catch(() => undefined);
      runInAction(() => {
        store.user = null;
        store.status = 'anonymous';
      });
      applyTheme(store.theme); // back to OS default
    },

    /** Persist a theme choice (optimistic; reverts on failure). */
    async setTheme(theme: ThemeName): Promise<void> {
      const prev = store.user;
      if (store.user) {
        runInAction(() => {
          store.user = { ...store.user!, settings: { ...store.user!.settings, theme } };
        });
      }
      applyTheme(theme);
      try {
        await apiFetch('/settings', { method: 'PATCH', body: JSON.stringify({ theme }) });
      } catch {
        runInAction(() => {
          store.user = prev;
        });
        applyTheme(store.theme);
      }
    },

    /** Persist a display-name change (optimistic; reverts on failure). */
    async setDisplayName(name: string): Promise<void> {
      const prev = store.user;
      if (!store.user) return;
      runInAction(() => {
        store.user = { ...store.user!, displayName: name };
      });
      try {
        await apiFetch('/profile', { method: 'PATCH', body: JSON.stringify({ displayName: name }) });
      } catch {
        runInAction(() => {
          store.user = prev;
        });
      }
    },
  });

  return store;
}
