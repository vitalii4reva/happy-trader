import { WebSocketServer, WebSocket, type RawData } from 'ws';
import type { Server } from 'node:http';
import type { WSClientMessage } from 'shared';
import { verifyWsCookie } from '../auth/middleware';
import type { MarketEngine } from '../market/engine';

/** Mutates a client's subscription set from a raw client message. Exported for testing. */
export function applyClientMessage(symbols: Set<string>, raw: string): void {
  let msg: WSClientMessage;
  try {
    msg = JSON.parse(raw) as WSClientMessage;
  } catch {
    return; // ignore malformed frames
  }
  if (msg.type === 'subscribe') {
    for (const s of msg.symbols) symbols.add(s);
  } else if (msg.type === 'unsubscribe') {
    for (const s of msg.symbols) symbols.delete(s);
  }
}

/** Attaches a cookie-authed WS server on /ws that streams each client its subscribed ticks. */
export function createWsHub(httpServer: Server, engine: MarketEngine): WebSocketServer {
  const wss = new WebSocketServer({ noServer: true });
  const subscriptions = new Map<WebSocket, Set<string>>();

  httpServer.on('upgrade', (req, socket, head) => {
    if (req.url !== '/ws') return; // not ours — leave for other handlers
    if (!verifyWsCookie(req)) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  });

  wss.on('connection', (ws) => {
    const symbols = new Set<string>();
    subscriptions.set(ws, symbols);
    ws.on('message', (data: RawData) => applyClientMessage(symbols, data.toString()));
    ws.on('close', () => subscriptions.delete(ws));
    ws.on('error', () => subscriptions.delete(ws));
  });

  // One batched frame per step — each client gets only its subscribed ticks.
  engine.onTick((ticks) => {
    for (const [ws, symbols] of subscriptions) {
      if (ws.readyState !== WebSocket.OPEN) continue;
      const mine = ticks.filter((t) => symbols.has(t.symbol));
      if (mine.length > 0) ws.send(JSON.stringify({ type: 'ticks', ticks: mine }));
    }
  });

  return wss;
}
