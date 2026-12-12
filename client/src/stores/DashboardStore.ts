import { makeAutoObservable, runInAction } from 'mobx';
import type { MosaicNode } from 'react-mosaic-component';
import type { SymbolMeta, Widget, WidgetType, Candle } from 'shared';
import { apiFetch } from '../api/client';
import { createWidgetStore, type WidgetStore } from './WidgetStore';
import type { RootStore } from './RootStore';
import { balancedTree, leavesOf } from '../lib/mosaicTree';
import { assignColors } from '../lib/symbolColors';

export type DashboardStatus = 'loading' | 'ready' | 'error';

const LAYOUT_DEBOUNCE_MS = 400;

function defaultConfig(type: WidgetType): Record<string, unknown> {
  return type === 'text' ? { content: '' } : {};
}

export interface DashboardStore {
  readonly root: RootStore;
  readonly symbols: SymbolMeta[];
  readonly layout: MosaicNode<string> | null;
  readonly status: DashboardStatus;
  load(): Promise<void>;
  addWidget(type: WidgetType, symbols: string[], config?: Record<string, unknown>): Promise<void>;
  removeWidget(id: string): Promise<void>;
  setLayout(tree: MosaicNode<string> | null): void;
  loadDemoLayout(): Promise<void>;
  loadBigDemo(): Promise<void>;
  retryWidget(id: string): Promise<void>;
  updateWidgetConfig(id: string, config: Record<string, unknown>): Promise<void>;
  updateWidgetSymbols(id: string, symbols: string[], colors: Record<string, string>): Promise<void>;
}

/**
 * Orchestrates the dashboard: loads/persists widgets + mosaic layout via REST,
 * and mounts each widget into the RootStore (which owns the WS subscriptions).
 * Layout is rebalanced on add/remove and persisted; manual resize/drag persists
 * debounced via setLayout until the next structural change.
 */
export function createDashboardStore(root: RootStore): DashboardStore {
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  function persistLayout(): void {
    void apiFetch('/layout', {
      method: 'PUT',
      body: JSON.stringify({ layout: store.layout }),
    }).catch(() => undefined);
  }

  function persistLayoutDebounced(): void {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(persistLayout, LAYOUT_DEBOUNCE_MS);
  }

  const historyCache = new Map<string, Candle[]>();
  const inflight = new Map<string, Promise<Candle[]>>();

  /** Fetch a symbol's history once and share it across widgets (failed fetches don't cache). */
  function ensureHistory(symbol: string): Promise<Candle[]> {
    const cached = historyCache.get(symbol);
    if (cached) return Promise.resolve(cached);
    let pending = inflight.get(symbol);
    if (!pending) {
      pending = apiFetch<Candle[]>(`/market/history/${symbol}`)
        .then((candles) => {
          historyCache.set(symbol, candles);
          inflight.delete(symbol);
          return candles;
        })
        .catch((err) => {
          inflight.delete(symbol);
          throw err;
        });
      inflight.set(symbol, pending);
    }
    return pending;
  }

  /** Load all of a widget's symbol histories, toggling its loading/error state. */
  async function loadWidgetHistory(ws: WidgetStore): Promise<void> {
    // Seeded demo widget that showcases the per-widget error + retry UI (cleared by retryWidget).
    if (ws.config.demoError) {
      ws.setLoading(false);
      ws.setError('Failed to load market data');
      return;
    }
    if (ws.type === 'text' || ws.symbols.length === 0) {
      ws.setLoading(false);
      return;
    }
    ws.setLoading(true);
    ws.setError(null);
    try {
      await Promise.all(ws.symbols.map(async (s) => ws.setHistory(s, await ensureHistory(s))));
      ws.setLoading(false);
    } catch {
      ws.setError('Failed to load market data');
      ws.setLoading(false);
    }
  }

  function mountWidget(w: Widget): void {
    const ws = createWidgetStore({ id: w.id, type: w.type, symbols: w.symbols, config: w.config });
    root.addWidget(ws);
    void loadWidgetHistory(ws);
  }

  const store = makeAutoObservable(
    {
      root,
      symbols: [] as SymbolMeta[],
      layout: null as MosaicNode<string> | null,
      status: 'loading' as DashboardStatus,

      async load(): Promise<void> {
        try {
          const [symbols, widgets, saved] = await Promise.all([
            apiFetch<SymbolMeta[]>('/market/symbols'),
            apiFetch<Widget[]>('/widgets'),
            apiFetch<MosaicNode<string> | null>('/layout'),
          ]);
          runInAction(() => {
            store.symbols = symbols;
            for (const w of widgets) mountWidget(w);
            const ids = widgets.map((w) => w.id);
            const savedLeaves = leavesOf(saved);
            const usable =
              saved != null &&
              savedLeaves.length === ids.length &&
              savedLeaves.every((id) => ids.includes(id));
            store.layout = usable ? saved : balancedTree(ids);
            store.status = 'ready';
          });
        } catch {
          runInAction(() => {
            store.status = 'error';
          });
        }
      },

      async addWidget(
        type: WidgetType,
        symbols: string[],
        config?: Record<string, unknown>,
      ): Promise<void> {
        const w = await apiFetch<Widget>('/widgets', {
          method: 'POST',
          body: JSON.stringify({ type, symbols, config: config ?? defaultConfig(type) }),
        });
        runInAction(() => {
          mountWidget(w);
          store.layout = balancedTree([...leavesOf(store.layout), w.id]);
        });
        persistLayout();
      },

      async removeWidget(id: string): Promise<void> {
        await apiFetch(`/widgets/${id}`, { method: 'DELETE' });
        runInAction(() => {
          root.removeWidget(id);
          const ids = leavesOf(store.layout).filter((x) => x !== id);
          store.layout = ids.length ? balancedTree(ids) : null;
        });
        persistLayout();
      },

      setLayout(tree: MosaicNode<string> | null): void {
        store.layout = tree;
        persistLayoutDebounced();
      },

      async loadDemoLayout(): Promise<void> {
        await store.addWidget('candle', ['AAPL']);
        await store.addWidget('bar', ['AAPL', 'TSLA', 'NVDA']);
        await store.addWidget('datagrid', ['AAPL', 'TSLA', 'NVDA', 'MSFT', 'BTC-USD']);
        await store.addWidget('text', []);
        // One widget seeded in the error state to showcase per-widget error + retry.
        await store.addWidget('pie', ['AAPL', 'TSLA', 'NVDA'], { demoError: true });
      },

      /** A dense ~21-widget board across all types/symbols — a stress + showcase layout
       *  (one widget seeded in the error state to show per-widget error + retry). */
      async loadBigDemo(): Promise<void> {
        const specs: [WidgetType, string[], Record<string, unknown>?][] = [
          ['candle', ['AAPL']],
          ['candle', ['MSFT']],
          ['candle', ['NVDA']],
          ['candle', ['GOOGL']],
          ['candle', ['TSLA']],
          ['candle', ['BTC-USD']],
          ['candle', ['ETH-USD']],
          ['bar', ['AAPL', 'MSFT', 'NVDA']],
          ['bar', ['TSLA', 'AMZN', 'META']],
          ['bar', ['BTC-USD', 'ETH-USD']],
          ['bar', ['AAPL', 'GOOGL', 'SPY']],
          ['pie', ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'META']],
          ['pie', ['BTC-USD', 'ETH-USD']],
          ['pie', ['AAPL', 'TSLA', 'NVDA']],
          ['datagrid', ['AAPL', 'MSFT', 'NVDA', 'GOOGL', 'TSLA', 'AMZN', 'META', 'SPY', 'BTC-USD', 'ETH-USD']],
          ['datagrid', ['AAPL', 'MSFT', 'NVDA', 'GOOGL']],
          ['datagrid', ['BTC-USD', 'ETH-USD']],
          ['datagrid', ['TSLA', 'AMZN', 'META', 'SPY']],
          ['text', []],
          ['text', []],
          ['pie', ['AAPL', 'TSLA', 'NVDA'], { demoError: true }], // seeded in the error state
        ];
        for (const [type, symbols, config] of specs) {
          const w = await apiFetch<Widget>('/widgets', {
            method: 'POST',
            body: JSON.stringify({ type, symbols, config: config ?? defaultConfig(type) }),
          });
          runInAction(() => {
            mountWidget(w);
            store.layout = balancedTree([...leavesOf(store.layout), w.id]);
          });
        }
        persistLayout();
      },

      async retryWidget(id: string): Promise<void> {
        const ws = root.widgets.get(id);
        if (!ws) return;
        // The demo error widget recovers on retry: drop the flag, then load for real.
        if (ws.config.demoError) ws.setConfig({ ...ws.config, demoError: false });
        await loadWidgetHistory(ws);
      },

      async updateWidgetConfig(id: string, config: Record<string, unknown>): Promise<void> {
        const ws = root.widgets.get(id);
        if (!ws) return;
        const prev = ws.config;
        ws.setConfig(config); // optimistic
        try {
          await apiFetch(`/widgets/${id}`, { method: 'PATCH', body: JSON.stringify({ config }) });
        } catch {
          ws.setConfig(prev); // revert on failure
        }
      },

      async updateWidgetSymbols(
        id: string,
        symbols: string[],
        colors: Record<string, string>,
      ): Promise<void> {
        const ws = root.widgets.get(id);
        if (!ws) return;
        const prevSymbols = ws.symbols;
        const prevConfig = ws.config;
        const config = { ...ws.config, colors: assignColors(symbols, colors) };
        const symbolsChanged =
          symbols.length !== prevSymbols.length || symbols.some((s, i) => s !== prevSymbols[i]);

        root.setWidgetSymbols(id, symbols); // optimistic: re-subscribe WS + update widget.symbols
        ws.setConfig(config);
        if (symbolsChanged) void loadWidgetHistory(ws); // fetch history for any new symbols

        try {
          await apiFetch(`/widgets/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({ symbols, config }),
          });
        } catch {
          root.setWidgetSymbols(id, prevSymbols);
          ws.setConfig(prevConfig);
        }
      },
    },
    { root: false }, // already an observable store — don't re-wrap it
  );

  return store;
}
