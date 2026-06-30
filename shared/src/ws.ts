/** A single price update for one symbol. `t` is unix seconds. */
export interface Tick {
  symbol: string;
  price: number;
  t: number;
}

/** Messages the client sends over the WebSocket. */
export type WSClientMessage =
  | { type: 'subscribe'; symbols: string[] }
  | { type: 'unsubscribe'; symbols: string[] };

/** Messages the server pushes over the WebSocket — one batched frame per step. */
export type WSServerMessage = { type: 'ticks'; ticks: Tick[] };
