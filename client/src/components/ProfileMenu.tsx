import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import type { ThemeName } from 'shared';
import { authStore } from '../stores';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length >= 2 ? parts[0][0] + parts[1][0] : (parts[0]?.slice(0, 2) ?? '?');
  return letters.toUpperCase();
}

/** Top-right avatar dropdown: edit display name, switch theme, sign out. */
export const ProfileMenu = observer(() => {
  const user = authStore.user;
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');

  function startEdit() {
    setName(user?.displayName ?? '');
    setEditing(true);
  }
  function save() {
    const trimmed = name.trim();
    if (trimmed) void authStore.setDisplayName(trimmed);
    setEditing(false);
  }
  function close() {
    setEditing(false);
    setOpen(false);
  }

  const themeBtn = (t: ThemeName, label: string) => (
    <button
      onClick={() => void authStore.setTheme(t)}
      className={`flex-1 rounded px-2 py-1 text-xs ${
        authStore.theme === t ? 'bg-accent text-white' : 'text-subtle hover:bg-elevated'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Profile menu"
        className="grid h-8 w-8 place-items-center rounded-full bg-accent text-xs font-semibold text-white"
      >
        {initials(user?.displayName ?? '?')}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={close} />
          <div className="absolute right-0 z-50 mt-2 w-60 rounded-lg border border-line bg-panel p-2 text-ink shadow-xl">
            {editing ? (
              <div className="flex items-center gap-1 p-1">
                <input
                  aria-label="Display name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && save()}
                  className="min-w-0 flex-1 rounded bg-elevated px-2 py-1 text-sm text-ink outline-none focus:ring-1 focus:ring-accent"
                />
                <button
                  onClick={save}
                  className="rounded bg-accent px-2 py-1 text-xs text-white hover:bg-accent-hover"
                >
                  Save
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 p-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{user?.displayName}</div>
                  <div className="truncate text-xs text-faint">@{user?.username}</div>
                </div>
                <button onClick={startEdit} className="shrink-0 text-xs text-accent hover:underline">
                  Edit
                </button>
              </div>
            )}

            <hr className="my-1 border-line" />

            <div className="flex items-center justify-between gap-2 px-2 py-1.5">
              <span className="text-sm text-subtle">Theme</span>
              <div className="flex w-32 gap-1">
                {themeBtn('light', 'Light')}
                {themeBtn('dark', 'Dark')}
              </div>
            </div>

            <hr className="my-1 border-line" />

            <button
              onClick={() => void authStore.logout()}
              className="w-full rounded px-2 py-1.5 text-left text-sm text-subtle hover:bg-elevated"
            >
              Sign out
            </button>
          </div>
        </>
      )}
    </div>
  );
});
