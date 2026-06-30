import 'dotenv/config';
import { createServer } from 'node:http';
import { createApp } from './app';
import { getDb } from './db/connection';
import { migrate } from './db/migrate';
import { SYMBOLS } from './market/symbols';
import { fetchHistory } from './market/history';
import { MarketEngine } from './market/engine';
import { createWsHub } from './ws/hub';

const port = Number(process.env.PORT ?? 3210);

async function main(): Promise<void> {
  await migrate(getDb());

  // Seed the engine from each symbol's latest history close (real or synthetic fallback).
  const engine = new MarketEngine();
  await Promise.all(
    SYMBOLS.map(async ({ symbol }) => {
      const history = await fetchHistory(symbol);
      const last = history.at(-1);
      if (last) engine.seed({ [symbol]: last.c });
    }),
  );
  engine.start();

  const server = createServer(createApp({ serveStatic: true }));
  createWsHub(server, engine);
  server.listen(port, () => {
    console.log(`happy-trader listening on :${port}`);
  });
}

main().catch((err: unknown) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
