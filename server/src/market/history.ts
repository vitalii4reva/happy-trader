import YahooFinance from 'yahoo-finance2';
import type { Candle } from 'shared';

// v3 is class-based; one shared instance, survey notice suppressed.
const yahooFinance = new YahooFinance({ suppressNotices: ['yahooSurvey'] });

const HISTORY_DAYS = 90;
const DAY_SECONDS = 86_400;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic synthetic OHLCV seeded by symbol — fallback when yahoo is unavailable. */
export function synthHistory(symbol: string, endTimeMs: number = Date.now()): Candle[] {
  const rand = mulberry32(hashSeed(symbol));
  const nowSec = Math.floor(endTimeMs / 1000);
  let price = 50 + rand() * 450; // base 50–500
  const candles: Candle[] = [];
  for (let i = HISTORY_DAYS; i > 0; i--) {
    const o = price;
    const c = Math.max(1, o + (rand() - 0.5) * 0.04 * o); // ±2% drift
    const h = Math.max(o, c) * (1 + rand() * 0.01);
    const l = Math.min(o, c) * (1 - rand() * 0.01);
    candles.push({
      t: nowSec - i * DAY_SECONDS,
      o: round2(o),
      h: round2(h),
      l: round2(l),
      c: round2(c),
      v: Math.floor(rand() * 1_000_000),
    });
    price = c;
  }
  return candles;
}

/** Real OHLCV from yahoo-finance2, with synthetic fallback so the demo always works. */
export async function fetchHistory(symbol: string): Promise<Candle[]> {
  // Deterministic, offline, network-free history for E2E/CI (no flaky yahoo calls).
  if (process.env.MARKET_SYNTHETIC === '1') return synthHistory(symbol);
  try {
    const period1 = new Date(Date.now() - HISTORY_DAYS * DAY_SECONDS * 1000);
    const result = await yahooFinance.chart(symbol, { period1, interval: '1d' });
    const candles: Candle[] = result.quotes
      .filter((q) => q.open != null && q.high != null && q.low != null && q.close != null)
      .map((q) => ({
        t: Math.floor(new Date(q.date).getTime() / 1000),
        o: round2(q.open as number),
        h: round2(q.high as number),
        l: round2(q.low as number),
        c: round2(q.close as number),
        v: q.volume ?? 0,
      }));
    if (candles.length > 0) return candles;
  } catch {
    // network / parse failure → fall through to synthetic
  }
  return synthHistory(symbol);
}
