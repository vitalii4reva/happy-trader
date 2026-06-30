# Happy Trader

A realtime trader analytics dashboard — a configurable grid of widgets streaming live
stock & crypto prices, with layouts, notes, and theme that persist per user.

**Live demo: [hp.mysoto.space](https://hp.mysoto.space)** — sign in with `demo` / `demo`.

The realtime price feed is **simulated** (a seeded random-walk engine), seeded from **real
historical candles** pulled once on load. This keeps the demo live and free of paid market-data
feeds while charts still start from real prices. See [Key design decisions](#key-design-decisions).

---

## Features

- **Configurable widget grid** ([react-mosaic](https://github.com/nomcopter/react-mosaic)) — drag,
  resize, split; the layout is saved and restored per user.
- **Five widget types** — Candlestick, Bar, Pie, Data grid, and editable Trade notes.
- **Realtime updates** over a single WebSocket, batched one frame per tick step.
- **Per-widget symbols & colours** — edit a widget's symbols inline; each symbol keeps its colour.
  Candlesticks render a single symbol; add more and they switch to normalized %-change lines so a
  $280 stock and a $58k coin compare on one axis.
- **Light / dark theme** — follows the OS by default, switchable, persisted in the DB (survives
  reload and re-login).
- **One-click demos** — a starter layout (one widget seeded in the error state to show the
  per-widget error + retry UI) and a 20-widget stress layout.
- **Auth** — JWT in an httpOnly cookie; a `demo` user is seeded on first run.

## Tech stack

| Layer    | Choices |
| -------- | ------- |
| Language | TypeScript (strict), Node 20 |
| Backend  | Express 4 · `ws` · better-sqlite3 · zod · argon2 · jsonwebtoken · yahoo-finance2 |
| Frontend | React 18 · Vite 5 · Tailwind 3 · MobX · react-mosaic · lightweight-charts · Chart.js |
| Tests    | Vitest · supertest · React Testing Library · Playwright |
| Tooling  | npm workspaces (monorepo) · tsx (no build step on the server) |

## Architecture

A three-package npm-workspaces monorepo:

- **`shared/`** — types, the WebSocket message contract, and zod schemas used by both sides.
- **`server/`** — Express REST API + WebSocket hub + SQLite. Run directly with `tsx` (no compile step).
- **`client/`** — React SPA with MobX stores.

**Single origin.** In production the Express server serves the REST API, the WebSocket, *and* the
built React app — one origin, no CORS. In dev, Vite proxies `/api` and `/ws` to the server.

**Hybrid data model.** On startup the server fetches ~90 days of daily candles per symbol
(`yahoo-finance2`, with a deterministic synthetic fallback) and seeds the price engine from each
symbol's last close. A random-walk `MarketEngine` then ticks every 333 ms and the WS hub pushes
each client only the symbols it subscribed to.

```
 Browser (React + MobX)                       Server (Express + tsx)
 ┌───────────────────────────┐                ┌──────────────────────────────┐
 │ Mosaic grid of widgets    │  GET /history  │ /api/market  ── yahoo-finance2│
 │  └ WidgetStore (per tile) │ ◀───────────── │              (synthetic fallbk)│
 │ RootStore  ── routes ticks│                │ /api/widgets /layout (CRUD)   │
 │ AuthStore  ── theme/user  │  REST + cookie │ /api/auth /settings /profile  │
 │ WsConnection ── reconnect │ ◀────────────▶ │   └ SQLite (better-sqlite3)   │
 └────────────┬──────────────┘                │ MarketEngine ─ random walk    │
              │   ws://…/ws  {ticks:[…]}       │   └ WS hub ─ per-client subs  │
              └───────────────────────────────┘  (batched, one frame / step)  │
                                               └──────────────────────────────┘
```

## Getting started

**Prerequisites:** Node ≥ 20 and npm. (`better-sqlite3` builds a native addon on install.)

```bash
npm install
```

**Development** (two terminals — server with hot reload + Vite dev server with proxy):

```bash
npm run dev                # server on http://localhost:3210
npm -w client run dev      # client on http://localhost:5173 (proxies /api and /ws → :3210)
```

**Production-like** (Express serves the built client on one origin):

```bash
npm run build              # build the React client into client/dist
npm start                  # http://localhost:3210
```

**Configuration.** The server reads `.env` via dotenv; sensible defaults let it run with none.
Copy `.env.example` to `.env` to override:

| Var | Default | Notes |
| --- | ------- | ----- |
| `PORT` | `3210` | HTTP + WS port |
| `NODE_ENV` | `development` | `production` makes the auth cookie `Secure` |
| `JWT_SECRET` | dev fallback | **set a real one in production** (`openssl rand -hex 32`) |
| `DB_PATH` | `server/data/happy-trader.db` | `:memory:` for an ephemeral DB |
| `MARKET_SYNTHETIC` | _unset_ | `1` skips network history (deterministic, offline) |

## Testing

A full pyramid — the test task's core deliverable (feature ownership):

- **Unit** (Vitest) — market engine, MobX stores, zod validators, auth utils.
- **Integration** (supertest) — REST CRUD, validation, error codes, auth flow.
- **Component** (React Testing Library) — each widget type, loading/error states, login form.
- **E2E** (Playwright, 2 happy-paths) — see below.

```bash
npm run typecheck          # tsc --noEmit across all workspaces
npm test                   # unit + integration + component (Vitest)
npm run ci                 # typecheck + test + build  ← the gate

# E2E (first run downloads a browser):
npx playwright install chromium
npm run e2e
```

The E2E suite builds the app and runs it against a **fresh in-memory DB** with **synthetic market
data** (`DB_PATH=:memory:`, `MARKET_SYNTHETIC=1`) on a throwaway port — never the shared live demo.
It covers: _login → add widget → see live data → edit notes → reload persists_, and
_login → delete widget → reload keeps it gone_.

## Project structure

```
happy-trader/
├─ shared/   src/{types,ws,schemas}.ts        # contract shared by both sides
├─ server/   src/
│  ├─ app.ts · index.ts                        # express app · bootstrap (http + ws)
│  ├─ routes/   auth · market · widgets · user # REST endpoints
│  ├─ db/       connection · migrate · *.repo  # SQLite + repositories
│  ├─ auth/     jwt · password · middleware     # argon2 + JWT cookie
│  ├─ market/   symbols · history · engine      # data + random-walk engine
│  └─ ws/       hub.ts                           # cookie-authed WS, per-client subs
├─ client/   src/
│  ├─ stores/   Root · Auth · Dashboard · Widget # MobX (functional factories)
│  ├─ components/widgets/                         # 5 widget types + frame
│  ├─ pages/    Login · Dashboard
│  └─ lib/      widgetData · symbolColors · theme
└─ tests/e2e/                                     # Playwright specs
```

## REST + WebSocket API

All `/api/*` routes except `auth/login` require the auth cookie.

| Method | Path | Purpose |
| ------ | ---- | ------- |
| `POST` | `/api/auth/login` · `/logout` · `GET /me` | session lifecycle (sets httpOnly cookie) |
| `GET`  | `/api/market/symbols` | the fixed pool of 10 symbols |
| `GET`  | `/api/market/history/:symbol` | ~90 daily candles |
| `GET POST PATCH DELETE` | `/api/widgets[/:id]` | widget CRUD |
| `GET PUT` | `/api/layout` | the mosaic layout tree |
| `PATCH` | `/api/settings` · `/api/profile` | theme · display name |
| `WS` | `/ws` | client `{subscribe\|unsubscribe, symbols}` → server `{type:'ticks', ticks:[]}` |

## Key design decisions

- **Hybrid data feed** — real historical candles for an honest starting point, a simulated
  random-walk for realtime. No paid feed, always live, and `MARKET_SYNTHETIC=1` makes it fully
  deterministic and offline for tests.
- **JWT in an httpOnly + SameSite cookie** (not localStorage) — not reachable from JS, so XSS can't
  exfiltrate it; the same cookie authenticates the WebSocket upgrade.
- **MobX functional stores** — small `createXxxStore()` factories over closures rather than classes;
  the `RootStore` routes each tick to the subscribed widgets in one `runInAction` batch.
- **Batched WebSocket frames** — the engine emits all ticks for a step at once and the hub sends one
  frame per client, cutting realtime traffic ~10× versus per-symbol messages.
- **CSS-variable design tokens for theming** — semantic classes (`bg-surface`, `text-up`) bound to
  CSS vars swapped by a single `.dark` class, so the whole UI (and the canvas charts) re-themes with
  zero per-component `dark:` variants.
- **Single-origin Express** — serving API, WS, and static from one process means no CORS and a
  trivial, host-agnostic deploy.

## Deployment

The app is a single Node process: `npm run build` (client) then `npm start` (server). Express
serves the REST API, the WebSocket, and the static client on one origin, so it runs behind any
reverse proxy or Node host with no CORS to configure. The only required production setting is a
strong `JWT_SECRET` — see [Configuration](#getting-started).

Secrets live only in the server's `.env`, which is never committed (the repo ships `.env.example`).
The `demo / demo` credentials are intentionally public; the password is argon2-hashed, not plaintext.

## Out of scope (deliberate YAGNI)

Registration · OAuth/SSO · refresh tokens · multiple dashboards · price alerts · export ·
server-side session revocation · Postgres · mobile-first layout · i18n. Each was a conscious
"not needed for this demo" call rather than an omission.
