import { makeAutoObservable } from 'mobx';
import type { WidgetType, Candle, Tick } from 'shared';

export interface WidgetInit {
  id: string;
  type: WidgetType;
  symbols: string[];
  config: Record<string, unknown>;
}

export interface WidgetStore {
  readonly id: string;
  readonly type: WidgetType;
  readonly symbols: string[];
  readonly prices: ReadonlyMap<string, number>;
  readonly histories: ReadonlyMap<string, Candle[]>;
  readonly loading: boolean;
  readonly error: string | null;
  readonly config: Record<string, unknown>;
  applyTick(tick: Tick): void;
  setHistory(symbol: string, candles: Candle[]): void;
  setSymbols(symbols: string[]): void;
  setLoading(v: boolean): void;
  setError(e: string | null): void;
  setConfig(config: Record<string, unknown>): void;
}

/** Per-widget observable state. Created when a widget is added, disposed when removed. */
export function createWidgetStore(init: WidgetInit): WidgetStore {
  const store = makeAutoObservable({
    id: init.id,
    type: init.type,
    symbols: init.symbols,
    config: init.config,
    prices: new Map<string, number>(),
    histories: new Map<string, Candle[]>(),
    loading: true,
    error: null as string | null,

    applyTick(tick: Tick): void {
      store.prices.set(tick.symbol, tick.price);
    },
    setHistory(symbol: string, candles: Candle[]): void {
      store.histories.set(symbol, candles);
    },
    setSymbols(symbols: string[]): void {
      store.symbols = symbols;
    },
    setLoading(v: boolean): void {
      store.loading = v;
    },
    setError(e: string | null): void {
      store.error = e;
    },
    setConfig(config: Record<string, unknown>): void {
      store.config = config;
    },
  });
  return store;
}
