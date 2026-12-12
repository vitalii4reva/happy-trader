import { test, expect, vi, beforeEach } from 'vitest';

vi.mock('../api/client', () => ({
  apiFetch: vi.fn(),
  ApiError: class ApiError extends Error {},
}));

import { apiFetch } from '../api/client';
import { createDashboardStore } from './DashboardStore';
import { createRootStore } from './RootStore';
import { leavesOf } from '../lib/mosaicTree';
import type { WsConnection } from '../ws/connection';

const mockApi = apiFetch as unknown as ReturnType<typeof vi.fn>;
const CANDLE = { t: 1, o: 1, h: 1, l: 1, c: 1, v: 0 };

function fakeWs(): WsConnection {
  return {
    connect: vi.fn(),
    close: vi.fn(),
    send: vi.fn(),
    onTicks: () => () => {},
    onStatus: () => () => {},
  };
}

const newStore = () => createDashboardStore(createRootStore(fakeWs()));

/** Default history response so mounted widgets don't choke on the fetch. */
const history = (path: string) =>
  path.startsWith('/market/history/') ? Promise.resolve([CANDLE]) : null;

beforeEach(() => {
  mockApi.mockReset();
});

test('load fetches symbols/widgets/layout, restores widget stores, status ready', async () => {
  mockApi.mockImplementation((path: string) => {
    if (path === '/market/symbols') return Promise.resolve([{ symbol: 'AAPL', name: 'Apple' }]);
    if (path === '/widgets')
      return Promise.resolve([{ id: 'w1', type: 'datagrid', symbols: ['AAPL'], config: {} }]);
    if (path === '/layout') return Promise.resolve(null);
    return history(path) ?? Promise.resolve(undefined);
  });
  const d = newStore();
  await d.load();
  expect(d.status).toBe('ready');
  expect(d.symbols).toHaveLength(1);
  expect(d.root.widgets.has('w1')).toBe(true);
  expect(d.layout).toBe('w1');
});

test('load reuses a saved layout when its leaves match the widgets', async () => {
  const saved = { direction: 'row', first: 'w1', second: 'w2' };
  mockApi.mockImplementation((path: string) => {
    if (path === '/market/symbols') return Promise.resolve([]);
    if (path === '/widgets')
      return Promise.resolve([
        { id: 'w1', type: 'bar', symbols: ['AAPL'], config: {} },
        { id: 'w2', type: 'bar', symbols: ['TSLA'], config: {} },
      ]);
    if (path === '/layout') return Promise.resolve(saved);
    return history(path) ?? Promise.resolve(undefined);
  });
  const d = newStore();
  await d.load();
  expect(d.layout).toEqual(saved);
});

test('load rebuilds the layout when the saved tree is stale', async () => {
  const saved = { direction: 'row', first: 'old', second: 'gone' };
  mockApi.mockImplementation((path: string) => {
    if (path === '/market/symbols') return Promise.resolve([]);
    if (path === '/widgets')
      return Promise.resolve([{ id: 'w1', type: 'bar', symbols: ['AAPL'], config: {} }]);
    if (path === '/layout') return Promise.resolve(saved);
    return history(path) ?? Promise.resolve(undefined);
  });
  const d = newStore();
  await d.load();
  expect(d.layout).toBe('w1');
});

test('load sets status error when a fetch rejects', async () => {
  mockApi.mockRejectedValue(new Error('boom'));
  const d = newStore();
  await d.load();
  expect(d.status).toBe('error');
});

test('addWidget POSTs, mounts a widget store, grows + persists the layout', async () => {
  mockApi.mockImplementation((path: string, opts?: { method?: string }) => {
    if (path === '/widgets' && opts?.method === 'POST')
      return Promise.resolve({ id: 'new1', type: 'text', symbols: [], config: { content: '' } });
    return history(path) ?? Promise.resolve(undefined);
  });
  const d = newStore();
  await d.addWidget('text', []);
  expect(d.root.widgets.has('new1')).toBe(true);
  expect(d.layout).toBe('new1');
  expect(mockApi).toHaveBeenCalledWith('/layout', expect.objectContaining({ method: 'PUT' }));
});

test('removeWidget DELETEs, unmounts, and drops the leaf', async () => {
  mockApi.mockImplementation((path: string, opts?: { method?: string; body?: string }) => {
    if (path === '/widgets' && opts?.method === 'POST') {
      const body = JSON.parse(opts.body!) as { type: string; symbols: string[] };
      return Promise.resolve({
        id: body.type === 'bar' ? 'b1' : 't1',
        type: body.type,
        symbols: body.symbols,
        config: {},
      });
    }
    return history(path) ?? Promise.resolve(undefined);
  });
  const d = newStore();
  await d.addWidget('bar', ['AAPL']);
  await d.addWidget('text', []);
  expect(leavesOf(d.layout).sort()).toEqual(['b1', 't1']);

  await d.removeWidget('b1');
  expect(d.root.widgets.has('b1')).toBe(false);
  expect(d.layout).toBe('t1');

  await d.removeWidget('t1');
  expect(d.layout).toBeNull();
});

test('loadDemoLayout creates five example widgets incl. an error-state demo', async () => {
  let n = 0;
  mockApi.mockImplementation((path: string, opts?: { method?: string; body?: string }) => {
    if (path === '/widgets' && opts?.method === 'POST') {
      const body = JSON.parse(opts.body!) as { type: string; symbols: string[]; config: unknown };
      return Promise.resolve({ id: `demo${++n}`, type: body.type, symbols: body.symbols, config: body.config });
    }
    return history(path) ?? Promise.resolve(undefined);
  });
  const d = newStore();
  await d.loadDemoLayout();
  expect(d.root.widgets.size).toBe(5);
  expect(leavesOf(d.layout)).toHaveLength(5);
  const errored = [...d.root.widgets.values()].find((w) => w.error != null);
  expect(errored?.config.demoError).toBe(true);
});

test('loadBigDemo creates twenty-one widgets incl. an error-state demo', async () => {
  let n = 0;
  mockApi.mockImplementation((path: string, opts?: { method?: string; body?: string }) => {
    if (path === '/widgets' && opts?.method === 'POST') {
      const body = JSON.parse(opts.body!) as { type: string; symbols: string[]; config: unknown };
      return Promise.resolve({ id: `big${++n}`, type: body.type, symbols: body.symbols, config: body.config });
    }
    return history(path) ?? Promise.resolve(undefined);
  });
  const d = newStore();
  await d.loadBigDemo();
  expect(d.root.widgets.size).toBe(21);
  expect(leavesOf(d.layout)).toHaveLength(21);
  const errored = [...d.root.widgets.values()].find((w) => w.error != null);
  expect(errored?.config.demoError).toBe(true);
});

test('retryWidget reloads history and clears the loading flag', async () => {
  mockApi.mockImplementation((path: string, opts?: { method?: string }) => {
    if (path === '/widgets' && opts?.method === 'POST')
      return Promise.resolve({ id: 'w1', type: 'datagrid', symbols: ['AAPL'], config: {} });
    return history(path) ?? Promise.resolve(undefined);
  });
  const d = newStore();
  await d.addWidget('datagrid', ['AAPL']);
  await d.retryWidget('w1');
  const ws = d.root.widgets.get('w1')!;
  expect(ws.loading).toBe(false);
  expect(ws.histories.get('AAPL')).toEqual([CANDLE]);
});

test('updateWidgetConfig optimistically updates config and PATCHes', async () => {
  mockApi.mockImplementation((path: string, opts?: { method?: string }) => {
    if (path === '/widgets' && opts?.method === 'POST')
      return Promise.resolve({ id: 't1', type: 'text', symbols: [], config: { content: '' } });
    return history(path) ?? Promise.resolve(undefined);
  });
  const d = newStore();
  await d.addWidget('text', []);
  await d.updateWidgetConfig('t1', { content: 'saved note' });
  expect(d.root.widgets.get('t1')!.config).toEqual({ content: 'saved note' });
  expect(mockApi).toHaveBeenCalledWith('/widgets/t1', expect.objectContaining({ method: 'PATCH' }));
});

test('updateWidgetSymbols re-subscribes, stores colours, and PATCHes', async () => {
  mockApi.mockImplementation((path: string, opts?: { method?: string }) => {
    if (path === '/widgets' && opts?.method === 'POST')
      return Promise.resolve({ id: 'w1', type: 'bar', symbols: ['AAPL'], config: {} });
    return history(path) ?? Promise.resolve(undefined);
  });
  const d = newStore();
  await d.addWidget('bar', ['AAPL']);
  await d.updateWidgetSymbols('w1', ['AAPL', 'TSLA'], { AAPL: '#111111', TSLA: '#222222' });
  const ws = d.root.widgets.get('w1')!;
  expect(ws.symbols).toEqual(['AAPL', 'TSLA']);
  expect(ws.config.colors).toMatchObject({ AAPL: '#111111', TSLA: '#222222' });
  expect(mockApi).toHaveBeenCalledWith('/widgets/w1', expect.objectContaining({ method: 'PATCH' }));
});

test('retryWidget recovers a seeded demo-error widget', async () => {
  mockApi.mockImplementation((path: string, opts?: { method?: string }) => {
    if (path === '/widgets' && opts?.method === 'POST')
      return Promise.resolve({ id: 'e1', type: 'pie', symbols: ['AAPL'], config: { demoError: true } });
    return history(path) ?? Promise.resolve(undefined);
  });
  const d = newStore();
  await d.addWidget('pie', ['AAPL'], { demoError: true });
  const ws = d.root.widgets.get('e1')!;
  expect(ws.error).toBe('Failed to load market data');

  await d.retryWidget('e1');
  expect(ws.error).toBeNull();
  expect(ws.histories.get('AAPL')).toEqual([CANDLE]);
});
