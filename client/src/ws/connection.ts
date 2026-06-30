import type { WSClientMessage, Tick } from 'shared';

type TicksHandler = (ticks: Tick[]) => void;
type StatusHandler = (connected: boolean) => void;
type WsFactory = (url: string) => WebSocket;

const INITIAL_DELAY = 1000;
const MAX_DELAY = 15000;

export interface WsConnection {
  connect(): void;
  send(msg: WSClientMessage): void;
  onTicks(h: TicksHandler): () => void;
  onStatus(h: StatusHandler): () => void;
  close(): void;
}

/** Auto-reconnecting WebSocket wrapper. Injectable factory for tests. */
export function createWsConnection(
  url: string,
  factory: WsFactory = (u) => new WebSocket(u),
): WsConnection {
  let ws: WebSocket | null = null;
  const tickHandlers = new Set<TicksHandler>();
  const statusHandlers = new Set<StatusHandler>();
  let reconnectDelay = INITIAL_DELAY;
  let closedByUser = false;

  function emitStatus(connected: boolean): void {
    for (const h of statusHandlers) h(connected);
  }

  function open(): void {
    const socket = factory(url);
    ws = socket;
    socket.onopen = () => {
      reconnectDelay = INITIAL_DELAY;
      emitStatus(true);
    };
    socket.onmessage = (ev: MessageEvent) => {
      try {
        const msg = JSON.parse(String(ev.data)) as { type?: string; ticks?: unknown };
        if (msg.type === 'ticks' && Array.isArray(msg.ticks)) {
          const ticks = (msg.ticks as Tick[]).filter(
            (t) => t && t.symbol != null && t.price != null && t.t != null,
          );
          if (ticks.length > 0) for (const h of tickHandlers) h(ticks);
        }
      } catch {
        /* ignore malformed frame */
      }
    };
    socket.onclose = () => {
      emitStatus(false);
      if (!closedByUser) scheduleReconnect();
    };
    socket.onerror = () => {
      socket.close();
    };
  }

  function scheduleReconnect(): void {
    const delay = reconnectDelay;
    reconnectDelay = Math.min(reconnectDelay * 2, MAX_DELAY);
    setTimeout(() => {
      if (!closedByUser) open();
    }, delay);
  }

  return {
    connect() {
      closedByUser = false;
      open();
    },
    send(msg) {
      if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
    },
    onTicks(h) {
      tickHandlers.add(h);
      return () => {
        tickHandlers.delete(h);
      };
    },
    onStatus(h) {
      statusHandlers.add(h);
      return () => {
        statusHandlers.delete(h);
      };
    },
    close() {
      closedByUser = true;
      ws?.close();
    },
  };
}
