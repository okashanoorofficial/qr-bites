"use client";

import { memo, useMemo } from "react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion";
import {
  CheckCircle2,
  ChefHat,
  ClipboardList,
  Wifi,
  WifiOff,
} from "lucide-react";

import { KitchenOrderCard } from "@/components/kitchen/KitchenOrderCard";
import { cn } from "@/lib/utils";

import type {
  KitchenOrder,
  KitchenOrderStatus,
} from "@/hooks/useKitchenOrders";

interface KanbanBoardProps {
  orders: KitchenOrder[];
  isConnected: boolean;
  isLoading?: boolean;
  onMoveStatus: (
    orderId: string,
    newStatus: KitchenOrderStatus,
  ) => Promise<void>;
}

interface ColumnConfig {
  id: KitchenOrderStatus;
  title: string;
  description: string;
  icon: typeof ClipboardList;
  headerClass: string;
  iconClass: string;
  countClass: string;
}

const COLUMNS: ColumnConfig[] = [
  {
    id: "RECEIVED",
    title: "New Orders",
    description: "Waiting to be prepared",
    icon: ClipboardList,
    headerClass: "bg-primary/15 border-primary/25",
    iconClass: "text-primary",
    countClass: "bg-primary text-primary-foreground",
  },
  {
    id: "PREPARING",
    title: "Preparing",
    description: "Currently in the kitchen",
    icon: ChefHat,
    headerClass: "bg-secondary/30 border-secondary/50",
    iconClass: "text-secondary-foreground",
    countClass: "bg-secondary text-secondary-foreground",
  },
  {
    id: "READY",
    title: "Ready to Serve",
    description: "Waiting for collection",
    icon: CheckCircle2,
    headerClass: "bg-accent/10 border-accent/25",
    iconClass: "text-accent",
    countClass: "bg-accent text-accent-foreground",
  },
];

const COLUMN_TRANSITION = {
  type: "spring" as const,
  stiffness: 320,
  damping: 30,
};

function EmptyColumn({
  status,
}: {
  status: KitchenOrderStatus;
}) {
  const messages: Record<KitchenOrderStatus, string> = {
    RECEIVED: "No new orders",
    PREPARING: "Nothing cooking right now",
    READY: "No orders waiting",
    SERVED: "No served orders",
    CANCELLED: "No cancelled orders",
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex min-h-40 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/40 px-4 text-center"
    >
      <div className="grid h-12 w-12 place-items-center rounded-full bg-muted">
        <ClipboardList
          className="h-5 w-5 text-muted-foreground"
          aria-hidden
        />
      </div>

      <p className="mt-3 text-sm font-bold text-muted-foreground">
        {messages[status]}
      </p>

      <p className="mt-1 text-xs text-muted-foreground/70">
        New activity will appear here.
      </p>
    </motion.div>
  );
}

function LoadingColumn() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 2 }, (_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-card border border-border/50 bg-card p-4"
        >
          <div className="flex justify-between">
            <div className="h-6 w-20 rounded-lg bg-muted" />
            <div className="h-6 w-16 rounded-full bg-muted" />
          </div>

          <div className="mt-5 h-12 rounded-xl bg-muted" />

          <div className="mt-5 space-y-3">
            <div className="h-3 w-3/4 rounded bg-muted" />
            <div className="h-3 w-1/2 rounded bg-muted" />
          </div>

          <div className="mt-5 h-12 rounded-2xl bg-muted" />
        </div>
      ))}
    </div>
  );
}

export const KanbanBoard = memo(function KanbanBoard({
  orders,
  isConnected,
  isLoading = false,
  onMoveStatus,
}: KanbanBoardProps) {
  const reduceMotion = useReducedMotion() ?? false;

  const groupedOrders = useMemo(() => {
    const groups: Record<KitchenOrderStatus, KitchenOrder[]> = {
      RECEIVED: [],
      PREPARING: [],
      READY: [],
      SERVED: [],
      CANCELLED: [],
    };

    for (const order of orders) {
      groups[order.status].push(order);
    }

    for (const status of Object.keys(groups) as KitchenOrderStatus[]) {
      groups[status].sort(
        (a, b) =>
          new Date(a.createdAt).getTime() -
          new Date(b.createdAt).getTime(),
      );
    }

    return groups;
  }, [orders]);

  const activeOrderCount =
    groupedOrders.RECEIVED.length +
    groupedOrders.PREPARING.length +
    groupedOrders.READY.length;

  return (
    <LayoutGroup id="kitchen-kanban">
      <div className="min-h-screen">
        {/* Dashboard header */}
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Kitchen Display
            </h1>

            <p className="mt-1 text-sm text-muted-foreground">
              Live order management
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-full bg-card px-4 py-2 shadow-sm">
              <span
                className={cn(
                  "h-2.5 w-2.5 rounded-full",
                  isConnected
                    ? "animate-pulse bg-secondary-foreground"
                    : "bg-destructive",
                )}
              />

              <span className="text-xs font-bold text-foreground">
                {isConnected ? "Live updates" : "Reconnecting..."}
              </span>

              {isConnected ? (
                <Wifi className="h-4 w-4 text-secondary-foreground" />
              ) : (
                <WifiOff className="h-4 w-4 text-destructive" />
              )}
            </div>

            <div className="rounded-full bg-primary/15 px-4 py-2">
              <span className="text-xs font-bold text-foreground">
                {activeOrderCount} Active{" "}
                {activeOrderCount === 1 ? "Order" : "Orders"}
              </span>
            </div>
          </div>
        </header>

        {/* Kanban columns */}
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
          {COLUMNS.map((column) => {
            const Icon = column.icon;
            const columnOrders = groupedOrders[column.id];

            return (
              <section
                key={column.id}
                aria-label={`${column.title} column`}
                className="min-w-0"
              >
                {/* Column heading */}
                <div
                  className={cn(
                    "mb-4 flex items-center justify-between rounded-2xl border p-4",
                    column.headerClass,
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-card shadow-sm">
                      <Icon
                        className={cn("h-5 w-5", column.iconClass)}
                        aria-hidden
                      />
                    </div>

                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-bold text-foreground">
                        {column.title}
                      </h2>

                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {column.description}
                      </p>
                    </div>
                  </div>

                  <motion.span
                    key={columnOrders.length}
                    initial={
                      reduceMotion
                        ? false
                        : { scale: 0.7, opacity: 0 }
                    }
                    animate={{ scale: 1, opacity: 1 }}
                    transition={COLUMN_TRANSITION}
                    className={cn(
                      "grid h-8 min-w-8 shrink-0 place-items-center rounded-full px-2 text-xs font-bold tabular-nums",
                      column.countClass,
                    )}
                  >
                    {columnOrders.length}
                  </motion.span>
                </div>

                {/* Column cards */}
                <motion.div
                  layout
                  className="space-y-4"
                  transition={
                    reduceMotion
                      ? { duration: 0.01 }
                      : COLUMN_TRANSITION
                  }
                >
                  {isLoading ? (
                    <LoadingColumn />
                  ) : (
                    <AnimatePresence mode="popLayout" initial={false}>
                      {columnOrders.length === 0 ? (
                        <EmptyColumn
                          key={`empty-${column.id}`}
                          status={column.id}
                        />
                      ) : (
                        columnOrders.map((order) => (
                          <KitchenOrderCard
                            key={order.id}
                            order={order}
                            onMoveStatus={onMoveStatus}
                          />
                        ))
                      )}
                    </AnimatePresence>
                  )}
                </motion.div>
              </section>
            );
          })}
        </div>

        {/* Footer */}
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-4">
          <p className="text-xs text-muted-foreground">
            QR Bites · Kitchen Management System
          </p>

          <p className="text-xs text-muted-foreground">
            {isConnected
              ? "Real-time connection active"
              : "Automatic reconnection enabled · 5s polling fallback"}
          </p>
        </footer>
      </div>
    </LayoutGroup>
  );
});
