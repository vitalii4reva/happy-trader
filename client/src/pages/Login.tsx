import { useState, type FormEvent } from 'react';
import { observer } from 'mobx-react-lite';
import type { AuthStore } from '../stores/AuthStore';

export const Login = observer(({ auth }: { auth: AuthStore }) => {
  const [username, setUsername] = useState('demo');
  const [password, setPassword] = useState('demo');

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void auth.login(username, password);
  }

  return (
    <main className="grid min-h-screen place-items-center bg-surface text-ink">
      <form
        onSubmit={onSubmit}
        className="w-80 space-y-4 rounded-xl border border-line bg-panel p-6 shadow-xl"
      >
        <h1 className="text-xl font-bold tracking-tight">Happy Trader</h1>

        <div className="space-y-1">
          <label htmlFor="username" className="block text-sm text-muted">
            Username
          </label>
          <input
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            className="w-full rounded bg-elevated px-3 py-2 text-ink outline-none focus:ring-2 focus:ring-accent"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="password" className="block text-sm text-muted">
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            className="w-full rounded bg-elevated px-3 py-2 text-ink outline-none focus:ring-2 focus:ring-accent"
          />
        </div>

        {auth.error && <p className="text-sm text-red-500">{auth.error}</p>}

        <button
          type="submit"
          className="w-full rounded bg-accent py-2 font-medium text-white transition hover:bg-accent-hover"
        >
          Sign in
        </button>

        <p className="text-center text-xs text-faint">
          Demo: <code className="text-subtle">demo / demo</code>
        </p>
      </form>
    </main>
  );
});
