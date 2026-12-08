# Deploying QR Bites

QR Bites is a **single long-running Next.js server** with a SQLite database
file on disk. That one sentence decides where it should live.

- The kitchen board keeps a **Server-Sent Events** connection open, and ticket
  updates are broadcast from an in-process `EventEmitter`. Everything must run
  in **one** Node process.
- SQLite is a **file**, so the host needs a disk that survives restarts
  (or you accept that the demo data resets).

That is why a static host or a "functions" host is not a drop-in fit for this
build. Below are the hosts that work today, cheapest first.

| Host | Cost | Works out of the box | Disk survives restarts | Notes |
| --- | --- | --- | --- | --- |
| **Render** (Blueprint, free) | $0 | ✅ | ❌ (ephemeral) | Sleeps after 15 min idle; demo data re-seeds on restart. Perfect for a pitch. |
| **Render** (Starter + disk) | ~$7/mo | ✅ | ✅ | Same setup, add a persistent disk. |
| **Railway** | ~$5 credit, then usage | ✅ | ✅ (volume) | Easiest "leave it running" option for a real restaurant. |
| **Fly.io** | Pay-as-you-go | ✅ | ✅ (volume) | More setup; good if you already use Fly. |
| **VPS / Docker** | VPS price | ✅ | ✅ | `pnpm build && pnpm start:prod` behind Caddy/Nginx. |
| **Vercel / Netlify** | $0 | ⚠️ partial | ❌ | No persistent SQLite, and SSE/emitter are per-instance. Needs the Postgres upgrade below. |

---

## Option A — Render (free, for the client demo)

The repo ships a `render.yaml` blueprint, so this is close to two clicks.

1. Push the repo to GitHub (already done if you are reading it there).
2. Go to **Render Dashboard → New + → Blueprint**.
3. Pick the `qr-bites` repository and click **Apply**. Render reads
   `render.yaml`, installs pnpm, builds Next, runs the migrations, seeds the
   demo menu, and starts the server.
4. When the deploy is green, open the `onrender.com` URL — that is your client
   link. The QR codes on **Admin → Tables & QR** already point at it.

**Free-plan realities (say this out loud before a demo):**

- The service **sleeps after 15 minutes without traffic**. The first hit after
  that takes ~30–60 seconds. Open the link yourself a couple of minutes before
  the call so the client never sees the cold start.
- The disk is **ephemeral**: a deploy or restart resets the database and
  re-seeds the demo menu. Orders placed during the call are fine; they are just
  not permanent.
- To keep data, switch the service to the **Starter** plan and add a disk
  mounted at `/data`, then set `DATABASE_URL=file:/data/qr-bites.db`.
  The start script creates the directory and seeds only when the file is missing.

## Option B — Railway (recommended for a real deployment)

Railway keeps a volume and does not sleep, so the demo data and real orders
survive restarts.

1. **New Project → Deploy from GitHub repo** and pick `qr-bites`.
2. **Variables** → add:
   - `DATABASE_URL = file:/data/qr-bites.db`
   - `NEXT_TELEMETRY_DISABLED = 1`
3. **Settings → Volumes** → add a volume mounted at **`/data`**.
4. **Settings → Build**: `pnpm install --frozen-lockfile && pnpm build`
   **Start**: `sh scripts/start-production.sh`
   (Railway usually detects pnpm on its own thanks to `packageManager`.)
5. **Settings → Networking → Generate Domain**. That is the shareable link.

The first boot applies `prisma migrate deploy`, seeds the menu, and then starts
Next. Later boots keep the database as-is.

## Option C — VPS or Docker

On any Linux box with Node 22 and pnpm:

```bash
git clone https://github.com/okashanoorofficial/qr-bites.git
cd qr-bites
cp .env.example .env          # set DATABASE_URL=file:/var/lib/qr-bites/qr-bites.db
pnpm install
pnpm build
sudo mkdir -p /var/lib/qr-bites
pnpm start:prod               # PORT=3000 by default
```

Put Caddy or Nginx in front for HTTPS. Because this is one Node process, do not
run multiple replicas behind the proxy — the SSE stream and the in-process
event bus assume a single instance.

---

## After the first deploy

1. **Open `/api/health`** — it should return
   `{"ok":true,"tables":8,"menuItems":16,...}`. Render uses this as the health
   check; you can use it to warm the service.
2. **Printed QR codes.** The admin page builds them from the request host, so
   they work automatically. If your host does not forward the original host, set
   `NEXT_PUBLIC_APP_URL=https://your-domain.com` and redeploy.
3. **Custom domain.** Add it in Render/Railway, then set
   `NEXT_PUBLIC_APP_URL` to the custom domain and redeploy so newly printed
   QR sheets encode it.
4. **Before a real restaurant launch**, add a staff PIN in front of `/admin`
   and `/kitchen` (not built yet — see Roadmap) and take database backups.

## Share a link today, before any deploy

If you need a public URL in the next five minutes, tunnel the already-running
server from the machine that hosts it:

```bash
# Cloudflare quick tunnel — no account needed, HTTPS URL, dies when you stop it
cloudflared tunnel --url http://localhost:3000

# or ngrok
ngrok http 3000
```

The `https://….trycloudflare.com` URL is public while the command runs, so use
it for the call and stop it afterwards. Treat it like a demo: the admin pages
are unauthenticated.

## Why not Netlify or Vercel (as shipped)?

Both run your code as short-lived serverless functions. Three things break:

- **SQLite needs a disk.** A function's filesystem is ephemeral and not shared,
  so the menu and orders would reset or diverge between invocations.
- **The kitchen stream is a long-lived response.** Streaming works for a while
  on both platforms, but functions are time-limited, and the 5-second SWR
  fallback would be doing the real work.
- **The event bus is in-process.** `ORDER_CREATED` is published to listeners in
  the same Node process. With more than one function instance, some kitchen
  boards would never hear it (the polling fallback still converges, but the
  "instant" part is gone).

If serverless is a hard requirement, the clean upgrade is **Postgres + a shared
pub/sub**:

1. Switch `prisma/schema.prisma` to `provider = "postgresql"`, point
   `DATABASE_URL` at Neon/Supabase, and regenerate the migration.
2. Replace the better-sqlite3 adapter in `src/lib/prisma.ts` with
   `@prisma/adapter-pg`.
3. Replace `src/lib/realtime.ts` with Redis pub/sub (or Pusher/Ably) so every
   instance fans out the same events.

That is a focused day of work, not a rewrite. Until then, a single Node process
is both simpler and more honest for a restaurant.

---

## Five-minute pitch script

Use two browser tabs (or your phone + laptop):

1. **Admin → Tables & QR** — "Every table gets its own QR. We print this sheet
   and stick one card on each table."
2. Scan/open **Table 1** on the phone — "The guest sees this table's menu. No
   app, no login." Add a dish, open the cart, type "no onions", place the order.
3. Switch to **/kitchen** — "The ticket is already here, with the note and a
   timer." Press **Start Preparing**, then **Mark as Ready**, then
   **Mark as Served**.
4. Back in **Admin** — "Today's orders and revenue, live. Menu changes go live
   on the next scan; mark a dish sold out and it stays visible with a badge."
5. Close on the constraints: one small server, one QR sheet per table, works on
   the guest's own phone.
