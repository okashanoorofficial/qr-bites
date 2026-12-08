"use client";

import { memo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Check,
  Loader2,
  Minus,
  UtensilsCrossed,
} from "lucide-react";

import { OrderTimer } from "@/components/kitchen/OrderTimer";
import { Button } from "@/components/ui/button";
import { centsToCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

import type {
  KitchenOrder,
  KitchenOrderStatus,
} from "@/hooks/useKitchenOrders";

interface KitchenOrderCardProps {
  order: KitchenOrder;
  onMoveStatus: (
    orderId: string,
    newStatus: KitchenOrderStatus,
  ) => Promise<void>;
}

const NEXT_STATUS: Record<
  KitchenOrderStatus,
  KitchenOrderStatus | null
> = {
  RECEIVED: "PREPARING",
  PREPARING: "READY",
  READY: "SERVED",
  SERVED: null,
  CANCELLED: null,
};

const STATUS_CONFIG: Record<
  KitchenOrderStatus,
  {
    label: string;
    buttonLabel: string;
    buttonClass: string;
    badgeClass: string;
  }
> = {
  RECEIVED: {
    label: "New Order",
    buttonLabel: "Start Preparing",
    buttonClass: "bg-primary text-primary-foreground hover:bg-primary/90",
    badgeClass: "bg-primary/15 text-foreground",
  },
  PREPARING: {
    label: "In Progress",
    buttonLabel: "Mark as Ready",
    buttonClass: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
    badgeClass: "bg-secondary/35 text-foreground",
  },
  READY: {
    label: "Ready to Serve",
    buttonLabel: "Mark as Served",
    buttonClass: "bg-accent text-accent-foreground hover:bg-accent/90",
    badgeClass: "bg-accent/15 text-foreground",
  },
  SERVED: {
    label: "Served",
    buttonLabel: "Served",
    buttonClass: "bg-muted text-muted-foreground",
    badgeClass: "bg-muted text-muted-foreground",
  },
  CANCELLED: {
    label: "Cancelled",
    buttonLabel: "Cancelled",
    buttonClass: "bg-muted text-muted-foreground",
    badgeClass: "bg-destructive/10 text-destructive",
  },
};

export const KitchenOrderCard = memo(function KitchenOrderCard({
  order,
  onMoveStatus,
}: KitchenOrderCardProps) {
  const reduceMotion = useReducedMotion() ?? false;
  const [isMoving, setIsMoving] = useState(false);

  const config = STATUS_CONFIG[order.status];
  const nextStatus = NEXT_STATUS[order.status];

  const handleMove = async (): Promise<void> => {
    if (!nextStatus || isMoving) return;

    setIsMoving(true);

    try {
      await onMoveStatus(order.id, nextStatus);
    } finally {
      setIsMoving(false);
    }
  };

  return (
    <motion.article
      layout
      layoutId={`kitchen-order-${order.id}`}
      initial={
        reduceMotion
          ? false
          : { opacity: 0, scale: 0.95, y: 12 }
      }
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={
        reduceMotion
          ? { opacity: 0 }
          : { opacity: 0, scale: 0.94, y: -8 }
      }
      transition={
        reduceMotion
          ? { duration: 0.01 }
          : {
              layout: {
                type: "spring",
                stiffness: 350,
                damping: 30,
              },
              opacity: { duration: 0.2 },
            }
      }
      className="overflow-hidden rounded-card border border-border/70 bg-card p-4 shadow-lg shadow-primary/10"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Ticket
          </p>

          <h3 className="mt-0.5 text-2xl font-bold tabular-nums text-foreground">
            #{order.ticketNumber}
          </h3>
        </div>

        <div className="flex flex-col items-end gap-2">
          <OrderTimer createdAt={order.statusChangedAt} />

          <span
            className={cn(
              "rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider",
              config.badgeClass,
            )}
          >
            {config.label}
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="mt-4 flex items-center gap-3 rounded-2xl bg-muted/70 p-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/20">
          <UtensilsCrossed
            className="h-5 w-5 text-primary"
                aria-hidden
          />
        </div>

        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Table
          </p>

          <p className="truncate text-base font-bold text-foreground">
            {order.table.label || `Table ${order.table.number}`}
          </p>
        </div>

        <span className="ml-auto shrink-0 text-sm font-bold tabular-nums text-muted-foreground">
          {order.items.reduce(
            (total, item) => total + item.quantity,
            0,
          )}{" "}
          items
        </span>
      </div>

      {/* Items */}
      <div className="mt-4">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Order Items
        </p>

        <ul className="space-y-3">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-start gap-2">
              <span className="grid h-6 min-w-6 place-items-center rounded-lg bg-primary/15 px-1 text-xs font-bold tabular-nums text-foreground">
                {item.quantity}x
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground">
                  {item.nameSnapshot}
                </p>

                {item.note && (
                  <p className="mt-1 flex items-start gap-1 text-xs text-muted-foreground">
                    <Minus
                      className="mt-0.5 h-3 w-3 shrink-0"
                      aria-hidden
                    />
                    {item.note}
                  </p>
                )}
              </div>

              <span className="shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">
                {centsToCurrency(
                  item.unitPriceCents * item.quantity,
                )}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* General order note */}
      {order.note && (
        <div className="mt-4 rounded-xl border border-accent/20 bg-accent/10 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Special Instructions
          </p>

          <p className="mt-1 text-sm font-medium text-foreground">
            {order.note}
          </p>
        </div>
      )}

      {/* Total */}
      <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3">
        <span className="text-sm font-bold text-muted-foreground">
          Order Total
        </span>

        <span className="text-lg font-bold tabular-nums text-foreground">
          {centsToCurrency(order.totalCents)}
        </span>
      </div>

      {/* Action */}
      {nextStatus && (
        <Button
          type="button"
          onClick={handleMove}
          disabled={isMoving}
          className={cn(
            "mt-4 h-12 w-full rounded-2xl font-bold shadow-sm transition-transform active:scale-[0.98]",
            config.buttonClass,
          )}
        >
          {isMoving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Updating Order...
            </>
          ) : (
            <>
              {nextStatus === "SERVED" ? (
                <Check className="mr-2 h-4 w-4" />
              ) : (
                <UtensilsCrossed className="mr-2 h-4 w-4" />
              )}

              {config.buttonLabel}
            </>
          )}
        </Button>
      )}
    </motion.article>
  );
});
