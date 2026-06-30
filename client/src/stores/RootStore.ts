import { makeAutoObservable, runInAction } from 'mobx';
import type { Tick } from 'shared';
import type { WsConnection } from '../ws/connection';
import type { WidgetStore } from './WidgetStore';

export interface RootStore {
  readonly connected: boolean;
  readonly widgets: ReadonlyMap<string, WidgetStore>;
  addWidget(widget: WidgetStore): void;
  removeWidget(id: string): void;
  setWidgetSymbols(id: string, symbols: string[]): void;
}

/**
 * Owns the single WS connection and routes ticks to subscribed widgets.
 * Subscriptions are reference-counted: the first widget on a symbol sends a WS
 * `subscribe`, the last to leave sends `unsubscribe` — so the wire carries each
 * symbol once regardless of how many widgets show it.
 */
export function createRootStore(ws: WsConnection): RootStore {
  const symbolSubs = new Map<string, Set<WidgetStore>>();

  function subscribe(symbol: string, widget: WidgetStore): void {
    let set = symbolSubs.get(symbol);
    if (!set) {
      set = new Set();
      symbolSubs.set(symbol, set);
      ws.send({ type: 'subscribe', symbols: [symbol] }); // first subscriber → go on the wire
    }
    set.add(widget);
  }

  function unsubscribe(symbol: string, widget: WidgetStore): void {
    const set = symbolSubs.get(symbol);
    if (!set) return;
    set.delete(widget);
    if (set.size === 0) {
      symbolSubs.delete(symbol);
      ws.send({ type: 'unsubscribe', symbols: [symbol] }); // last subscriber → leave the wire
    }
  }

  const store = makeAutoObservable({
    connected: false,
    widgets: new Map<string, WidgetStore>(),

    addWidget(widget: WidgetStore): void {
      store.widgets.set(widget.id, widget);
      for (const symbol of widget.symbols) subscribe(symbol, widget);
    },
    removeWidget(id: string): void {
      const widget = store.widgets.get(id);
      if (!widget) return;
      for (const symbol of widget.symbols) unsubscribe(symbol, widget);
      store.widgets.delete(id);
    },
    setWidgetSymbols(id: string, symbols: string[]): void {
      const widget = store.widgets.get(id);
      if (!widget) return;
      const prev = new Set(widget.symbols);
      const next = new Set(symbols);
      for (const s of prev) if (!next.has(s)) unsubscribe(s, widget);
      for (const s of next) if (!prev.has(s)) subscribe(s, widget);
      widget.setSymbols(symbols);
    },
  });

  // Apply a whole batch in one transaction → each affected widget re-renders once
  // per step (≈3×/sec) instead of once per tick (≈30×/sec).
  ws.onTicks((ticks: Tick[]) => {
    runInAction(() => {
      for (const tick of ticks) {
        const set = symbolSubs.get(tick.symbol);
        if (set) for (const widget of set) widget.applyTick(tick);
      }
    });
  });

  ws.onStatus((connected) => {
    runInAction(() => {
      store.connected = connected;
    });
    if (connected) {
      for (const symbol of symbolSubs.keys()) ws.send({ type: 'subscribe', symbols: [symbol] });
    }
  });

  return store;
}
