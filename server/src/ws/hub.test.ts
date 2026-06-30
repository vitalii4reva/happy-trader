import { test, expect } from 'vitest';
import { createServer, type Server } from 'node:http';
import { WebSocket } from 'ws';
import { createApp } from '../app';
import { createWsHub, applyClientMessage } from './hub';
import { MarketEngine } from '../market/engine';
import { signToken } from '../auth/jwt';
import { AUTH_COOKIE } from '../auth/middleware';

function listen(engine: MarketEngine): Promise<{ server: Server; port: number }> {
  const server = createServer(createApp());
  createWsHub(server, engine);
  return new Promise((resolve) => {
    server.listen(0, () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      resolve({ server, port });
    });
  });
}

// --- unit: subscription registry ---

test('applyClientMessage subscribe adds symbols', () => {
  const s = new Set<string>();
  applyClientMessage(s, JSON.stringify({ type: 'subscribe', symbols: ['AAPL', 'TSLA'] }));
  expect([...s].sort()).toEqual(['AAPL', 'TSLA']);
});

test('applyClientMessage unsubscribe removes symbols', () => {
  const s = new Set(['AAPL', 'TSLA']);
  applyClientMessage(s, JSON.stringify({ type: 'unsubscribe', symbols: ['AAPL'] }));
  expect([...s]).toEqual(['TSLA']);
});

test('applyClientMessage ignores garbage', () => {
  const s = new Set(['AAPL']);
  applyClientMessage(s, 'not json');
  expect([...s]).toEqual(['AAPL']);
});

// --- integration: auth + subscribe + tick ---

test('authed client subscribes and receives only subscribed ticks', async () => {
  const engine = new MarketEngine(() => 1);
  engine.seed({ AAPL: 100, TSLA: 200 });
  const { server, port } = await listen(engine);
  const token = signToken({ uid: 1, username: 'demo' });
  const ws = new WebSocket(`ws://localhost:${port}/ws`, {
    headers: { Cookie: `${AUTH_COOKIE}=${token}` },
  });

  const msg = await new Promise<{ type: string; ticks: { symbol: string; t: number }[] }>(
    (resolve, reject) => {
      ws.on('open', () => ws.send(JSON.stringify({ type: 'subscribe', symbols: ['AAPL'] })));
      ws.on('message', (d) => resolve(JSON.parse(d.toString())));
      ws.on('error', reject);
      setTimeout(() => engine.step(1234), 60);
      setTimeout(() => reject(new Error('timeout')), 2000);
    },
  );

  expect(msg.type).toBe('ticks');
  expect(msg.ticks).toHaveLength(1); // only AAPL — TSLA filtered out
  expect(msg.ticks[0]).toMatchObject({ symbol: 'AAPL', t: 1234 });
  ws.close();
  server.close();
});

test('unauthed client is rejected at upgrade', async () => {
  const engine = new MarketEngine();
  const { server, port } = await listen(engine);
  const ws = new WebSocket(`ws://localhost:${port}/ws`); // no cookie

  const rejected = await new Promise<boolean>((resolve) => {
    ws.on('open', () => resolve(false));
    ws.on('error', () => resolve(true));
    ws.on('unexpected-response', () => resolve(true));
  });

  expect(rejected).toBe(true);
  server.close();
});
