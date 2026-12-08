# QR Bites

**Scan a table QR code → browse the menu → order → the ticket dings in the kitchen → food is served.**

QR Bites is a complete QR-code ordering system for a restaurant or hotel:

- Every table gets its own unguessable QR link. Printing them takes one click from the admin panel.
- Diners open the menu on their phone (no app install, no account), build a cart, add a note ("no onions, extra napkins"), and place the order.
- The kitchen sees the ticket **live** on a kanban board — *New → Preparing → Ready → Served* — with a bell sound, elapsed-time timer, and automatic reconnection.
- Managers run the menu from `/admin`: dishes, prices, sold-out toggles, tables, and the printable QR sheet.

Prices are stored as **integer cents** end to end, and every order freezes a snapshot of name + price at order time — so editing the menu later never rewrites a closed ticket.

## Demo flow (2 minutes)

```bash
pnpm install
cp .env.example .env
pnpm setup        # Prisma engine (Android only) + generate + migrate + seed
pnpm dev          # http://localhost:3000
```

Then:

1. Open `/admin/tables`, copy a table link (or open the home page's **Try the demo menu** button).
2. Add a couple of dishes and place an order.
3. Open `/kitchen` in another tab — the ticket is already there. Advance it column by column to *Served*.

> No login is built in yet: `/admin` and `/kitchen` are staff-only by convention (keep them off the diner Wi-Fi menu). See [Roadmap](#roadmap).

## Screenshots

A real run of the seeded demo data — the orders in these screenshots were placed
through the customer menu and moved through the kitchen board.

| Diner menu (phone) | Cart & note |
| --- | --- |
| ![Table menu](docs/screenshots/02-table-menu.png) | ![Cart review](docs/screenshots/04-cart.png) |

| Order sent to the kitchen | Live kitchen board |
| --- | --- |
| ![Order placed](docs/screenshots/05-order-placed.png) | ![Kitchen board](docs/screenshots/06-kitchen-board.png) |

| Admin overview | Tables & printable QR codes |
| --- | --- |
| ![Admin overview](docs/screenshots/09-admin-overview.png) | ![Tables and QR codes](docs/screenshots/12-admin-tables.png) |

The print sheet (`docs/screenshots/13-print-sheet.png`) is what comes out of
**Admin → Tables & QR → Print QR sheet**: one scannable card per active table.

## Routes

| Route | Who uses it | What it does |
| --- | --- | --- |
| `/` | Everyone | Landing page with a live link to the first active table's menu |
| `/table/[id]` | Diners | The menu for one table (`id` is an unguessable cuid from the QR code) |
| `/kitchen` | Kitchen staff | Live kanban board: New / Preparing / Ready, with ding + timers |
| `/admin` | Manager | Overview: orders & revenue today, active tickets, quick actions |
| `/admin/menu` | Manager | Searchable menu table — add, edit, delete, mark sold out |
| `/admin/tables` | Manager | Create tables, copy links, activate/deactivate, **print the QR sheet** |
| `GET /api/kitchen/orders` | Kitchen board | Orders snapshot (polled by SWR every 5s as a fallback) |
| `GET /api/kitchen/stream` | Kitchen board | SSE push stream for instant ticket updates |
| `GET /api/health` | Host / uptime check | `{ ok, tables, menuItems, openOrders }` — used by the Render health check |

## How ordering stays honest

- The browser only ever sends **item ids + quantities**. `placeOrder` re-reads every price from the database inside a transaction and computes the total itself — a tampered cart cannot invent a price.
- Order lines snapshot `nameSnapshot` / `unitPriceCents`, and `menuItemId` is nullable with `SetNull` on delete. Deleting a dish never corrupts an old ticket.
- Ticket numbers (`#42`) are assigned inside the same transaction as `max + 1`, which behaves identically on SQLite and Postgres.
- Status moves are validated twice: the client refuses invalid jumps, and the server action re-checks the transition map (`RECEIVED → PREPARING → READY → SERVED`, plus `CANCELLED` from the first two).

## Realtime, without WebSockets

Route handlers can't hold a socket upgrade, and the kitchen only needs server → client pushes. So:

1. Server actions publish to an in-process `EventEmitter` (`src/lib/realtime.ts`) **after** the database transaction commits.
2. `GET /api/kitchen/stream` forwards those events as Server-Sent Events (with a 25s heartbeat).
3. `useKitchenOrders` subscribes with `EventSource` **and** polls the snapshot every 5 seconds via SWR — if the stream drops (sleeping laptop, flaky Wi-Fi, serverless host), the board still converges within seconds.

One honest limitation: the in-process emitter only reaches clients connected to the **same Node process**. That's correct for a single restaurant server or a small VPS. If you later scale to multiple instances, swap `realtime.ts` for Redis pub/sub — the hook and SSE route stay unchanged.

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, React 19) |
| Language | TypeScript strict, Zod validation at every boundary |
| Database | Prisma 7 + SQLite through the better-sqlite3 driver adapter (the Postgres swap is documented in [DEPLOY.md](DEPLOY.md)) |
| Styling | Tailwind CSS 3 with RGB-channel design tokens + shadcn-style UI primitives on Radix |
| Motion | Framer Motion (springs, drag-to-dismiss cart sheet, layout-animated kanban) |
| Kitchen realtime | SSE + SWR polling fallback |
| QR codes | `qrcode.react` (render + printable sheet) |
| Extras | Sonner toasts, canvas-confetti on order success, Lucide icons |

Design tokens live in `src/app/globals.css` as `--token: R G B` triplets, which is what makes opacity modifiers like `bg-primary/15` render real alpha. Types are in `src/types/index.ts`; string formatting (cents → currency) lives only in `src/lib/format.ts`.

## Project structure

```
qr-bites/
├── prisma/
│   ├── schema.prisma        # Table / Category / MenuItem / Order / OrderItem
│   ├── seed.ts              # Demo categories, menu, and 8 tables (idempotent)
│   └── migrations/
├── public/
│   ├── sounds/ding.wav      # Kitchen bell (regenerate: node scripts/generate-ding.mjs)
│   ├── icons/               # PWA icons (regenerate: node scripts/generate-icons.mjs)
│   └── manifest.webmanifest
├── src/
│   ├── app/
│   │   ├── page.tsx                     # Landing + demo-menu link
│   │   ├── (customer)/table/[id]/       # Diner menu (server page + skeleton/error)
│   │   ├── (kitchen)/kitchen/           # Kitchen board
│   │   ├── (admin)/admin/               # Overview / menu / tables & QR
│   │   └── api/kitchen/                 # orders snapshot + SSE stream
│   ├── actions/               # Server actions: order / menu / table
│   ├── components/
│   │   ├── ui/                # shadcn-style primitives (button, sheet, dialog…)
│   │   ├── customer/          # Hero, FoodCard/Grid, CategoryPills, CartSheet…
│   │   ├── kitchen/           # KanbanBoard, KitchenOrderCard, OrderTimer, SoundToggle
│   │   ├── admin/             # Sidebar, StatCard, menu-table/, qr/
│   │   └── shared/            # Providers, ErrorState, Skeletons
│   ├── context/CartContext.tsx
│   ├── hooks/                 # useCart, useKitchenOrders, useDingSound
│   ├── lib/                   # prisma singleton, realtime, format, validations/
│   └── types/index.ts
├── scripts/
│   ├── setup-schema-engine.mjs  # Android/Termux Prisma engine shim (no-op elsewhere)
│   ├── generate-ding.mjs
│   ├── generate-icons.mjs
│   └── smoke.mjs                # End-to-end route checks against a running server
├── capacitor.config.ts          # Optional Android shell (phase 2, see below)
└── tailwind.config.ts
```

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Development server |
| `pnpm build` / `pnpm start` | Production build (webpack, for native-module compatibility) / serve |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm setup` | Engine shim + `prisma generate` + migrate + seed — the one-command first run |
| `pnpm start:prod` | Production entrypoint: migrate + seed only on a fresh database, then start the server (used by Render/Railway) |
| `pnpm db:migrate` | Create/update the local SQLite database from migrations |
| `pnpm db:seed` | Reset demo data (categories, menu, tables). **Clears existing orders.** |
| `pnpm smoke` | Hit `/`, `/kitchen`, `/admin*`, and the orders API on a running server |
| `pnpm verify:order` | Place demo orders through the real server actions and walk a ticket to Ready (writes demo tickets — re-seed to reset) |
| `pnpm cap:sync` / `cap:build` | Capacitor sync / Android debug build (phase 2) |

## Configuration

`.env.example` documents everything; locally you only need one variable (already in the example):

```bash
DATABASE_URL="file:./prisma/dev.db"
```

Optional:

- `NEXT_PUBLIC_APP_URL` — set this in production if your host doesn't forward the original host header; printed QR codes are built from it.
- Menu photos: remote image hosts must be allow-listed in `next.config.ts` under `images.remotePatterns` (Unsplash is allowed by default for the seed menu). Items without a photo render a clean placeholder tile.

## Put it online (client demo link)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/okashanoorofficial/qr-bites)

QR Bites is one long-running Node server with a SQLite file on disk, so a normal
web service is the right home — **not** a static or serverless host. Two paths
that work today:

- **Render (free, fastest)** — the repo ships `render.yaml`. Dashboard →
  **New + → Blueprint** → pick the repo → Apply. Render builds, migrates, seeds,
  and gives you an `onrender.com` URL. Free services sleep after 15 minutes and
  reset demo data on restart, so open the link once before the client call.
- **Railway (for a real restaurant)** — deploy from GitHub, add a volume at
  `/data`, set `DATABASE_URL=file:/data/qr-bites.db`, generate a domain. Orders
  and menu edits survive restarts.

**Vercel / Netlify** are not a drop-in fit for this build: their functions have
no persistent SQLite disk, and the kitchen push relies on one process. The
serverless upgrade path (Postgres + shared pub/sub) is written down in
[DEPLOY.md](DEPLOY.md), along with the full walkthrough, costs, custom domains,
troubleshooting, and a five-minute pitch script.

## Production database (Postgres)

The repo defaults to SQLite so a clone runs instantly. To move to Postgres (Neon, Supabase, RDS…):

1. In `prisma/schema.prisma`, change the datasource provider to `"postgresql"` and add `url = env("DATABASE_URL")`. Restore the `OrderStatus` enum if you want DB-level enforcement — the app validates statuses with Zod either way, so this step is optional.
2. Point `DATABASE_URL` at the hosted database.
3. Run `pnpm prisma migrate deploy` (or `migrate dev` while developing), then `pnpm db:seed`.
4. Replace the driver-adapter client in `src/lib/prisma.ts` with a standard `PrismaClient` — or keep the adapter pattern with your host's driver.

For Vercel/Netlify, see the serverless notes in [DEPLOY.md](DEPLOY.md) — the
5-second polling fallback keeps the board usable, but the instant push and the
SQLite file need a single process or a Postgres + Redis setup.

## Developing on Android / Termux

Two native pieces need help on Android; both are handled in-repo:

- **Prisma schema engine** — Prisma ships glibc binaries that can't run on Android's bionic libc, so `scripts/setup-schema-engine.mjs` downloads the arm64 engine and wraps it with `grun` (`pkg install glibc-runner`). `pnpm setup` runs it automatically; it's a no-op on normal Linux/macOS/Windows. The generated wrapper path lands in your local `.env` (git-ignored).
- **`better-sqlite3`** — there is no Android prebuild, so it compiles from source during install (`python3`, `make`, `g++`, and `node-gyp` required). If the install script can't find `node-gyp`, build it manually once:

  ```bash
  cd node_modules/.pnpm/better-sqlite3@*/node_modules/better-sqlite3
  node "$(npm root -g)/node-gyp/bin/node-gyp.js" rebuild --release
  cd ../../../../..
  pnpm install --ignore-scripts   # finish linking without re-running the failed script
  ```

## Android app (Capacitor, phase 2)

The web app is the product; an Android shell is optional. `capacitor.config.ts` is ready — it loads the deployed site in a native frame:

```bash
npm install @capacitor/core @capacitor/android
npm install -D @capacitor/cli
npx cap init "QR Bites" "com.qrbites.app" --web-dir public
npx cap add android
npx cap sync android
npm run cap:build   # debug APK via Gradle
```

Update `server.url` / `allowNavigation` in `capacitor.config.ts` to your production domain first.

## Roadmap

- Staff PIN / login protecting `/admin` and `/kitchen`
- Category management UI (currently seeded; dishes can be assigned to existing categories)
- Customer order tracking on the table page (poll ticket status)
- Payments / bill splitting
- Multi-branch support (one kitchen board per branch)

## License

MIT — see [LICENSE](LICENSE). Menu photos in the seed data come from Unsplash; replace them with your own before commercial use.
