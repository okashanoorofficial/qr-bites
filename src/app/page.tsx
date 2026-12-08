import Link from "next/link";
import {
  ArrowRight,
  ChefHat,
  LayoutDashboard,
  QrCode,
  UtensilsCrossed,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";

// Always read live table data; never prerender the demo link at build time.
export const dynamic = "force-dynamic";

async function getFirstActiveTableId(): Promise<string | null> {
  try {
    const table = await prisma.table.findFirst({
      where: { isActive: true },
      orderBy: { number: "asc" },
      select: { id: true },
    });

    return table?.id ?? null;
  } catch (error: unknown) {
    // A fresh clone before `pnpm setup` has no database yet. The home page
    // should explain that instead of crashing.
    console.error("Home page: could not load demo table.", error);
    return null;
  }
}

const FEATURES = [
  {
    icon: QrCode,
    title: "One QR per table",
    text: "Print a QR code, stick it on the table. Scanning opens that table's menu — the order is tied to the right table automatically.",
    tone: "bg-primary/15 text-primary",
  },
  {
    icon: ChefHat,
    title: "Kitchen never misses a ticket",
    text: "Orders appear on the kitchen kanban board instantly with a bell ding, then move New → Preparing → Ready as the cooks work.",
    tone: "bg-secondary/40 text-secondary-foreground",
  },
  {
    icon: LayoutDashboard,
    title: "Menu managed in minutes",
    text: "Add dishes, change prices, or mark something sold out from the admin panel. Diners see the new menu on their next scan.",
    tone: "bg-accent/15 text-accent",
  },
] as const;

export default async function HomePage() {
  const demoTableId = await getFirstActiveTableId();

  return (
    <main className="mx-auto w-full max-w-5xl px-5 pb-24 pt-10 sm:pt-16">
      <header className="text-center">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-primary">
          QR Bites
        </p>
        <h1 className="mx-auto mt-4 max-w-2xl text-4xl font-bold leading-tight text-foreground sm:text-5xl">
          Scan. Order.{" "}
          <span className="text-primary">Dinner is on its way.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
          Every table gets its own QR code. Diners browse the menu and order
          from their phone, and the ticket lands in the kitchen board the
          second they tap <span className="font-bold text-foreground">Place Order</span>.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {demoTableId ? (
            <Button asChild className="h-12 bg-accent px-7 text-base text-accent-foreground shadow-cta hover:bg-accent/90">
              <Link href={`/table/${demoTableId}`}>
                <UtensilsCrossed className="h-5 w-5" aria-hidden />
                Try the demo menu
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
          ) : (
            <p className="rounded-full bg-muted px-5 py-3 text-sm font-bold text-muted-foreground">
              Run <code className="font-bold text-foreground">pnpm setup</code> once, then refresh — the demo table link appears here.
            </p>
          )}

          <Button asChild variant="outline" className="h-12 px-7 text-base">
            <Link href="/kitchen">
              <ChefHat className="h-5 w-5" aria-hidden />
              Open kitchen board
            </Link>
          </Button>

          <Button asChild variant="ghost" className="h-12 px-7 text-base">
            <Link href="/admin">
              <LayoutDashboard className="h-5 w-5" aria-hidden />
              Admin panel
            </Link>
          </Button>
        </div>
      </header>

      <section
        aria-label="How QR Bites works"
        className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        {FEATURES.map((feature) => {
          const Icon = feature.icon;

          return (
            <article
              key={feature.title}
              className="rounded-card bg-card p-6 shadow-lg shadow-primary/10"
            >
              <div className={`grid h-12 w-12 place-items-center rounded-2xl ${feature.tone}`}>
                <Icon className="h-6 w-6" aria-hidden />
              </div>
              <h2 className="mt-4 text-lg font-bold text-foreground">
                {feature.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {feature.text}
              </p>
            </article>
          );
        })}
      </section>

      <section
        aria-label="The flow"
        className="mt-6 rounded-card bg-card px-6 py-6 shadow-lg shadow-primary/10"
      >
        <ol className="grid grid-cols-1 gap-4 text-sm font-bold text-foreground sm:grid-cols-4">
          {[
            "1. Diner scans the table QR",
            "2. Picks dishes, adds a note",
            "3. Ticket dings in the kitchen",
            "4. Ready → served, done",
          ].map((step) => (
            <li key={step} className="rounded-2xl bg-muted/60 px-4 py-3 text-center">
              {step}
            </li>
          ))}
        </ol>
      </section>

      <footer className="mt-10 text-center text-xs text-muted-foreground">
        QR Bites · Table QR menu + live kitchen board
      </footer>
    </main>
  );
}
