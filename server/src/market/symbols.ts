import type { SymbolMeta } from 'shared';

/** Fixed pool of 10 symbols for the whole app (stocks + ETF + crypto). */
export const SYMBOLS: SymbolMeta[] = [
  { symbol: 'AAPL', name: 'Apple' },
  { symbol: 'MSFT', name: 'Microsoft' },
  { symbol: 'NVDA', name: 'NVIDIA' },
  { symbol: 'GOOGL', name: 'Alphabet' },
  { symbol: 'TSLA', name: 'Tesla' },
  { symbol: 'AMZN', name: 'Amazon' },
  { symbol: 'META', name: 'Meta' },
  { symbol: 'SPY', name: 'S&P 500 ETF' },
  { symbol: 'BTC-USD', name: 'Bitcoin' },
  { symbol: 'ETH-USD', name: 'Ethereum' },
];

const SYMBOL_SET = new Set(SYMBOLS.map((s) => s.symbol));

export function isKnownSymbol(symbol: string): boolean {
  return SYMBOL_SET.has(symbol);
}
