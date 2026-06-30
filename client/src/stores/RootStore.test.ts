import { test, expect, vi } from 'vitest';
import { createRootStore } from './RootStore';
import { createWidgetStore } from './WidgetStore';
import type { WsConnection } from '../ws/connection';
import type { Tick, WSClientMessage } from 'shared';

function fakeWs() {
  let ticksCb: ((ticks: Tick[]) => void) | null = null;
  let statusCb: ((c: boolean) => void) | null = null;
  const sent: WSClientMessage[] = [];
  const ws: WsConnection = {
    connect: vi.fn(),
    close: vi.fn(),
    send: (m) => {
      sent.push(m);
    },
    onTicks: (h) => {
      ticksCb = h;
      return () => {};
    },
    onStatus: (h) => {
      statusCb = h;
      return () => {};
    },
  };
  return { ws, sent, emitTicks: (ts: Tick[]) => ticksCb?.(ts), emitStatus: (c: boolean) => statusCb?.(c) };
}

const widget = (id: string, symbols: string[]) =>
  createWidgetStore({ id, type: 'datagrid', symbols, config: {} });

test('addWidget subscribes its symbols over WS', () => {
  const { ws, sent } = fakeWs();
  const root = createRootStore(ws);
  root.addWidget(widget('w1', ['AAPL']));
  expect(sent).toContainEqual({ type: 'subscribe', symbols: ['AAPL'] });
});

test('two widgets on the same symbol subscribe WS only once (ref-count)', () => {
  const { ws, sent } = fakeWs();
  const root = createRootStore(ws);
  root.addWidget(widget('w1', ['AAPL']));
  root.addWidget(widget('w2', ['AAPL']));
  const subs = sent.filter((m) => m.type === 'subscribe' && m.symbols.includes('AAPL'));
  expect(subs).toHaveLength(1);
});

test('only the last subscriber removal unsubscribes WS', () => {
  const { ws, sent } = fakeWs();
  const root = createRootStore(ws);
  root.addWidget(widget('w1', ['AAPL']));
  root.addWidget(widget('w2', ['AAPL']));
  root.removeWidget('w1');
  expect(sent.filter((m) => m.type === 'unsubscribe')).toHaveLength(0);
  root.removeWidget('w2');
  expect(sent).toContainEqual({ type: 'unsubscribe', symbols: ['AAPL'] });
});

test('routeTick delivers only to subscribed widgets', () => {
  const { ws, emitTicks } = fakeWs();
  const root = createRootStore(ws);
  const w1 = widget('w1', ['AAPL']);
  const w2 = widget('w2', ['TSLA']);
  root.addWidget(w1);
  root.addWidget(w2);
  emitTicks([{ symbol: 'AAPL', price: 99, t: 1 }]);
  expect(w1.prices.get('AAPL')).toBe(99);
  expect(w2.prices.get('AAPL')).toBeUndefined();
});

test('reconnect re-subscribes all active symbols', () => {
  const { ws, sent, emitStatus } = fakeWs();
  const root = createRootStore(ws);
  root.addWidget(widget('w1', ['AAPL', 'TSLA']));
  sent.length = 0;
  emitStatus(true);
  expect(sent.some((m) => m.type === 'subscribe' && m.symbols.includes('AAPL'))).toBe(true);
  expect(sent.some((m) => m.type === 'subscribe' && m.symbols.includes('TSLA'))).toBe(true);
});
