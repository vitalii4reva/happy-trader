import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { createWsConnection, type WsConnection } from '../ws/connection';
import { createRootStore } from './RootStore';
import { createDashboardStore, type DashboardStore } from './DashboardStore';

function wsUrl(): string {
  const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
  return `${proto}://${window.location.host}/ws`;
}

const DashboardContext = createContext<DashboardStore | null>(null);

export function useDashboard(): DashboardStore {
  const store = useContext(DashboardContext);
  if (!store) throw new Error('useDashboard must be used within <DashboardProvider>');
  return store;
}

/** Creates the WS connection + stores once, connects on mount, tears down on unmount. */
export function DashboardProvider({ children }: { children: ReactNode }) {
  const ref = useRef<{ ws: WsConnection; dashboard: DashboardStore } | null>(null);
  if (!ref.current) {
    const ws = createWsConnection(wsUrl());
    const root = createRootStore(ws);
    ref.current = { ws, dashboard: createDashboardStore(root) };
  }

  useEffect(() => {
    const { ws, dashboard } = ref.current!;
    ws.connect();
    void dashboard.load();
    return () => ws.close();
  }, []);

  return <DashboardContext.Provider value={ref.current.dashboard}>{children}</DashboardContext.Provider>;
}
