import type { Tick } from 'shared';

type TickListener = (ticks: Tick[]) => void;

const STEP_PCT = 0.004; // ±0.2% per step

/**
 * Holds the latest price of each symbol and random-walks them. Deterministic when
 * given a fixed rng (tests); `Math.random` in production. Realtime via start().
 */
export class MarketEngine {
  private readonly prices = new Map<string, number>();
  private readonly listeners = new Set<TickListener>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly rng: () => number;

  constructor(rng: () => number = Math.random) {
    this.rng = rng;
  }

  /** Seed last prices, e.g. from each symbol's latest history close. */
  seed(prices: Record<string, number>): void {
    for (const [symbol, price] of Object.entries(prices)) {
      this.prices.set(symbol, price);
    }
  }

  lastPrice(symbol: string): number | undefined {
    return this.prices.get(symbol);
  }

  onTick(cb: TickListener): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  /** One random-walk step across all symbols; emits the batch once + returns it. */
  step(nowSec: number): Tick[] {
    const ticks: Tick[] = [];
    for (const [symbol, price] of this.prices) {
      const next = Math.max(0.01, price * (1 + (this.rng() - 0.5) * STEP_PCT));
      const rounded = Math.round(next * 100) / 100;
      this.prices.set(symbol, rounded);
      ticks.push({ symbol, price: rounded, t: nowSec });
    }
    for (const listener of this.listeners) listener(ticks);
    return ticks;
  }

  start(intervalMs = 333): void {
    if (this.timer) return;
    this.timer = setInterval(() => {
      this.step(Math.floor(Date.now() / 1000));
    }, intervalMs);
    this.timer.unref?.();
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
