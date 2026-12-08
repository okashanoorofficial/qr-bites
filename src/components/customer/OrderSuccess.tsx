"use client";

import { motion, useReducedMotion } from "framer-motion";

import { Button } from "@/components/ui/button";
import { centsToCurrency } from "@/lib/format";
import type { PlacedOrder } from "@/types";

interface OrderSuccessProps {
  order: PlacedOrder;
  tableNumber: number;
  onDone: () => void;
}

/** Shown inside the cart sheet after the kitchen accepts the order. Confetti is fired by CartSheet. */
export function OrderSuccess({ order, tableNumber, onDone }: OrderSuccessProps) {
  const reduceMotion = useReducedMotion() ?? false;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ type: "spring", stiffness: 320, damping: 28 }}
      className="flex flex-col items-center px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 text-center"
    >
      <div className="relative grid h-24 w-24 place-items-center">
        {!reduceMotion && (
          <span
            aria-hidden
            className="absolute inset-0 animate-pulse-ring rounded-full bg-secondary"
          />
        )}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 380, damping: 16, delay: 0.1 }}
          className="relative grid h-24 w-24 place-items-center rounded-full bg-secondary shadow-lg shadow-secondary/60"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-11 w-11 text-secondary-foreground"
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <motion.path
              d="M5 12.5l4.5 4.5L19 7.5"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.4, delay: 0.3, ease: "easeOut" }}
            />
          </svg>
        </motion.div>
      </div>

      <h3 className="mt-5 text-2xl font-bold text-foreground">Sent to the kitchen</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Ticket <span className="font-bold text-foreground">#{order.ticketNumber}</span> ·{" "}
        <span className="tabular-nums">{centsToCurrency(order.totalCents)}</span>
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Your food is on its way to Table {tableNumber}.
      </p>

      <Button
        type="button"
        onClick={onDone}
        className="mt-6 h-12 w-full rounded-2xl bg-primary text-base font-bold text-primary-foreground hover:bg-primary/90"
      >
        Done
      </Button>
    </motion.div>
  );
}
