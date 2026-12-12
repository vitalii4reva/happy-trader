import { lazy, Suspense, useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { authStore } from './stores';
import { applyTheme } from './lib/theme';
import { Login } from './pages/Login';
import { DashboardProvider } from './stores/context';
import { Dashboard } from './pages/Dashboard';

// First-visit prank — lazy so it never weighs on the normal bundle. Shown once per browser.
const EasterEgg = lazy(() => import('./easteregg/EasterEgg'));
const EGG_SEEN_KEY = 'ht-darkside-seen';

function eggUnseen(): boolean {
  try {
    return !localStorage.getItem(EGG_SEEN_KEY);
  } catch {
    return false; // SSR / blocked storage → just skip it
  }
}

const App = observer(() => {
  const [showEgg, setShowEgg] = useState(eggUnseen);

  useEffect(() => {
    applyTheme(authStore.theme); // OS theme until the user's saved choice loads
    void authStore.init();
  }, []);

  function dismissEgg() {
    try {
      localStorage.setItem(EGG_SEEN_KEY, '1');
    } catch {
      /* ignore */
    }
    setShowEgg(false);
  }

  const main =
    authStore.status === 'loading' ? (
      <main className="grid min-h-screen place-items-center bg-surface text-muted">Loading…</main>
    ) : authStore.status === 'anonymous' ? (
      <Login auth={authStore} />
    ) : (
      <DashboardProvider>
        <Dashboard />
      </DashboardProvider>
    );

  return (
    <>
      {main}
      {showEgg && (
        <Suspense fallback={null}>
          <EasterEgg onClose={dismissEgg} />
        </Suspense>
      )}
    </>
  );
});

export default App;
