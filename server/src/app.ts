import express from 'express';
import cookieParser from 'cookie-parser';
import fs from 'node:fs';
import path from 'node:path';
import { authRouter } from './routes/auth';
import { marketRouter } from './routes/market';
import { widgetsRouter, layoutRouter } from './routes/widgets';
import { settingsRouter, profileRouter } from './routes/user';
import { requireAuth } from './auth/middleware';

const clientDist = path.resolve(import.meta.dirname, '../../client/dist');
const indexHtml = path.join(clientDist, 'index.html');

export interface AppOptions {
  /** Serve the built React client + SPA fallback. Off in tests; on in production. */
  serveStatic?: boolean;
}

/** Builds the Express app without binding a port — so tests can drive it via supertest. */
export function createApp(opts: AppOptions = {}) {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());

  app.get('/health', (_req, res) => {
    res.json({ ok: true, uptime: process.uptime() });
  });

  // All API under /api/* so the SPA fallback can cleanly exclude it.
  app.use('/api/auth', authRouter);
  app.use('/api/market', requireAuth, marketRouter);
  app.use('/api/widgets', requireAuth, widgetsRouter);
  app.use('/api/layout', requireAuth, layoutRouter);
  app.use('/api/settings', requireAuth, settingsRouter);
  app.use('/api/profile', requireAuth, profileRouter);

  if (opts.serveStatic && fs.existsSync(indexHtml)) {
    // Hashed assets (index-<hash>.js) are immutable → cache for a year; the
    // hash-free index.html must always revalidate so new hashes are picked up.
    app.use(
      express.static(clientDist, {
        maxAge: '1y',
        immutable: true,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) res.setHeader('Cache-Control', 'no-cache');
        },
      }),
    );
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api')) {
        res.status(404).json({ error: 'not found' });
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(indexHtml);
    });
  }

  return app;
}
