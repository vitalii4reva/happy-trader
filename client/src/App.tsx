import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { authStore } from './stores';
import { applyTheme } from './lib/theme';
import { Login } from './pages/Login';
import { DashboardProvider } from './stores/context';
import { Dashboard } from './pages/Dashboard';

const App = observer(() => {
  useEffect(() => {
    applyTheme(authStore.theme); // OS theme until the user's saved choice loads
    void authStore.init();
  }, []);

  if (authStore.status === 'loading') {
    return (
      <main className="grid min-h-screen place-items-center bg-surface text-muted">Loading…</main>
    );
  }

  if (authStore.status === 'anonymous') {
    return <Login auth={authStore} />;
  }

  return (
    <DashboardProvider>
      <Dashboard />
    </DashboardProvider>
  );
});

export default App;
