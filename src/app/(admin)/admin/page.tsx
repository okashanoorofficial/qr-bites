import Link from "next/link";
import {
  ChefHat,
  ClipboardList,
  DollarSign,
  UtensilsCrossed,
} from "lucide-react";

import { StatCard } from "@/components/admin/StatCard";
import { Button } from "@/components/ui/button";
import { centsToCurrency } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUS_LABELS: Record<string, string> = {
  RECEIVED: "New",
  PREPARING: "Preparing",
  READY: "Ready",
  SERVED: "Served",
  CANCELLED: "Cancelled",
};

const STATUS_CLASSES: Record<string, string> = {
  RECEIVED: "bg-primary/15 text-foreground",
  PREPARING: "bg-secondary/40 text-secondary-foreground",
  READY: "bg-accent/15 text-foreground",
  SERVED: "bg-muted text-muted-foreground",
  CANCELLED: "bg-destructive/10 text-destructive",
};

export default async function AdminOverviewPage() {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [
    ordersToday,
    revenueToday,
    activeOrders,
    availableItems,
    totalItems,
    activeTables,
    recentOrders,
  ] = await Promise.all([
    prisma.order.count({
      where: { createdAt: { gte: todayStart }, status: { not: "CANCELLED" } },
    }),
    prisma.order.aggregate({
      where: { createdAt: { gte: todayStart }, status: { not: "CANCELLED" } },
      _sum: { totalCents: true },
    }),
    prisma.order.count({
      where: { status: { in: ["RECEIVED", "PREPARING", "READY"] } },
    }),
    prisma.menuItem.count({ where: { isAvailable: true } }),
    prisma.menuItem.count(),
    prisma.table.count({ where: { isActive: true } }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: {
        table: { select: { number: true, label: true } },
        _count: { select: { items: true } },
      },
    }),
  ]);

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-6 lg:px-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Overview
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Today at a glance — orders, revenue, and what the kitchen is holding right now.
        </p>
      </header>

      <section aria-label="Today's numbers" className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Orders today"
          value={String(ordersToday)}
          hint="Excludes cancelled"
          icon={ClipboardList}
          tone="primary"
        />
        <StatCard
          label="Revenue today"
          value={centsToCurrency(revenueToday._sum.totalCents ?? 0)}
          hint="Excludes cancelled"
          icon={DollarSign}
          tone="secondary"
        />
        <StatCard
          label="Active in kitchen"
          value={String(activeOrders)}
          hint="New + preparing + ready"
          icon={ChefHat}
          tone="accent"
        />
        <StatCard
          label="Live dishes"
          value={String(availableItems)}
          hint={`${totalItems} total · ${activeTables} active tables`}
          icon={UtensilsCrossed}
          tone="muted"
        />
      </section>

      <section className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-card bg-card p-5 shadow-lg shadow-primary/10 lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-foreground">Latest tickets</h2>
            <Button asChild variant="outline" size="sm">
              <Link href="/kitchen">Open kitchen board</Link>
            </Button>
          </div>

          {recentOrders.length === 0 ? (
            <p className="mt-6 text-center text-sm text-muted-foreground">
              No orders yet. Once a diner places one, the ticket shows up here.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-border/60">
              {recentOrders.map((order) => (
                <li
                  key={order.id}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm"
                >
                  <span className="font-bold tabular-nums text-foreground">
                    #{order.ticketNumber}
                  </span>
                  <span className="text-muted-foreground">
                    {order.table.label ?? `Table ${order.table.number}`}
                  </span>
                  <span className="text-muted-foreground">
                    {order._count.items}{" "}
                    {order._count.items === 1 ? "line" : "lines"}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide",
                      STATUS_CLASSES[order.status] ?? "bg-muted text-muted-foreground",
                    )}
                  >
                    {STATUS_LABELS[order.status] ?? order.status}
                  </span>
                  <span className="ml-auto font-bold tabular-nums text-foreground">
                    {centsToCurrency(order.totalCents)}
                  </span>
                  <span className="w-full text-xs text-muted-foreground sm:w-auto">
                    {order.createdAt.toLocaleTimeString([], {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-card bg-card p-5 shadow-lg shadow-primary/10">
          <h2 className="text-lg font-bold text-foreground">Quick actions</h2>
          <div className="mt-4 flex flex-col gap-2.5">
            <Button asChild className="justify-start">
              <Link href="/admin/menu">
                <UtensilsCrossed className="h-4 w-4" aria-hidden />
                Edit the menu
              </Link>
            </Button>
            <Button asChild variant="outline" className="justify-start">
              <Link href="/admin/tables">
                <ChefHat className="h-4 w-4" aria-hidden />
                Tables &amp; QR codes
              </Link>
            </Button>
            <Button asChild variant="secondary" className="justify-start">
              <Link href="/kitchen">
                <ClipboardList className="h-4 w-4" aria-hidden />
                Kitchen display
              </Link>
            </Button>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            Menu edits go live instantly — the next diner who scans a table
            QR sees the new dish, price, or sold-out badge.
          </p>
        </div>
      </section>
    </div>
  );
}
