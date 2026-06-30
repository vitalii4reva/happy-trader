import type { Candle } from 'shared';
import type { CandlestickData, UTCTimestamp } from 'lightweight-charts';

/** Map our OHLCV candles to lightweight-charts candlestick data (`t` is unix seconds). */
export function toCandlestickData(candles: Candle[]): CandlestickData[] {
  return candles.map((k) => ({
    time: k.t as UTCTimestamp,
    open: k.o,
    high: k.h,
    low: k.l,
    close: k.c,
  }));
}

/**
 * Map candles to a line series normalized to % change from the first close. Lets
 * different price scales (a $280 stock and a $58k coin) be compared on one axis.
 */
export function toNormalizedLine(candles: Candle[]): { time: UTCTimestamp; value: number }[] {
  if (candles.length === 0) return [];
  const base = candles[0].c;
  return candles.map((k) => ({
    time: k.t as UTCTimestamp,
    value: base === 0 ? 0 : (k.c / base - 1) * 100,
  }));
}

/** Last close of a history — the baseline for % change. undefined if no history. */
export function baseline(candles: Candle[] | undefined): number | undefined {
  if (!candles || candles.length === 0) return undefined;
  return candles[candles.length - 1].c;
}

/** Percent change of a live price vs a baseline close. 0 when either is missing/zero. */
export function changePct(price: number | undefined, prevClose: number | undefined): number {
  if (price == null || prevClose == null || prevClose === 0) return 0;
  return ((price - prevClose) / prevClose) * 100;
}

export interface SymbolRow {
  symbol: string;
  price: number | undefined;
  prevClose: number | undefined;
  changePct: number;
}

/** Per-symbol view model shared by datagrid/bar/pie: live price + baseline + change%. */
export function symbolRows(
  symbols: string[],
  prices: ReadonlyMap<string, number>,
  histories: ReadonlyMap<string, Candle[]>,
): SymbolRow[] {
  return symbols.map((symbol) => {
    const price = prices.get(symbol);
    const prevClose = baseline(histories.get(symbol));
    return { symbol, price, prevClose, changePct: changePct(price, prevClose) };
  });
}

/** Portfolio-share weights (%) by current price (falls back to baseline close). */
export function pieWeights(rows: SymbolRow[]): { symbol: string; pct: number }[] {
  const values = rows.map((r) => ({ symbol: r.symbol, value: r.price ?? r.prevClose ?? 0 }));
  const total = values.reduce((sum, v) => sum + v.value, 0);
  if (total === 0) return values.map((v) => ({ symbol: v.symbol, pct: 0 }));
  return values.map((v) => ({ symbol: v.symbol, pct: (v.value / total) * 100 }));
}

/** Fiat price formatting: 2 decimals, em-dash before the first tick. */
export function formatPrice(p: number | undefined): string {
  return p == null ? '—' : p.toFixed(2);
}
