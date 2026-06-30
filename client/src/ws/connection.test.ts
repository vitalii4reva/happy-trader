import { test, expect, vi, beforeEach, afterEach } from 'vitest';
import { createWsConnection } from './connection';
import type { Tick } from 'shared';

class FakeWS {
  static OPEN = 1;
  static CLOSED = 3;
  readyState = 0;
  onopen: (() => void) | null = null;
  onmessage: ((ev: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  sent: string[] = [];
  send(d: string) {
    this.sent.push(d);
  }
  close() {
    this.readyState = FakeWS.CLOSED;
    this.onclose?.();
  }
  emitOpen() {
    this.readyState = FakeWS.OPEN;
    this.onopen?.();
  }
  emitMessage(obj: unknown) {
    this.onmessage?.({ data: JSON.stringify(obj) });
  }
}

let created: FakeWS[] = [];
const factory = (_url: string) => {
  const w = new FakeWS();
  created.push(w);
  return w as unknown as WebSocket;
};

beforeEach(() => {
  created = [];
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

test('connect opens and reports connected status', () => {
  const c = createWsConnection('ws://x/ws', factory);
  const statuses: boolean[] = [];
  c.onStatus((s) => statuses.push(s));
  c.connect();
  created[0].emitOpen();
  expect(statuses).toContain(true);
});

test('tick batches reach onTicks handlers', () => {
  const c = createWsConnection('ws://x/ws', factory);
  const ticks: Tick[] = [];
  c.onTicks((batch) => ticks.push(...batch));
  c.connect();
  created[0].emitOpen();
  created[0].emitMessage({
    type: 'ticks',
    ticks: [
      { symbol: 'AAPL', price: 100, t: 5 },
      { symbol: 'TSLA', price: 200, t: 5 },
    ],
  });
  expect(ticks).toEqual([
    { symbol: 'AAPL', price: 100, t: 5 },
    { symbol: 'TSLA', price: 200, t: 5 },
  ]);
});

test('send delivers a subscribe frame when open', () => {
  const c = createWsConnection('ws://x/ws', factory);
  c.connect();
  created[0].emitOpen();
  c.send({ type: 'subscribe', symbols: ['AAPL'] });
  expect(JSON.parse(created[0].sent[0])).toEqual({ type: 'subscribe', symbols: ['AAPL'] });
});

test('reconnects after an unexpected close', () => {
  const c = createWsConnection('ws://x/ws', factory);
  c.connect();
  created[0].emitOpen();
  created[0].close();
  expect(created).toHaveLength(1);
  vi.advanceTimersByTime(1000);
  expect(created).toHaveLength(2);
});

test('close() stops further reconnection', () => {
  const c = createWsConnection('ws://x/ws', factory);
  c.connect();
  created[0].emitOpen();
  c.close();
  vi.advanceTimersByTime(20000);
  expect(created).toHaveLength(1);
});
