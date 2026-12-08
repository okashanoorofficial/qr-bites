"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ShoppingBag } from "lucide-react";

import { useCart } from "@/hooks/useCart";
import { centsToCurrency } from "@/lib/format";

interface FloatingCartButtonProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FloatingCartButton({
  open,
  onOpenChange,
}: FloatingCartButtonProps) {
  const { itemCount, totalCents } = useCart();
  const reduceMotion = useReducedMotion() ?? false;

  return (
    <AnimatePresence>
      {itemCount > 0 && !open && (
        <motion.button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label={`View cart, ${itemCount} ${itemCount === 1 ? "item" : "items"}, ${centsToCurrency(totalCents)}`}
          initial={reduceMotion ? false : { opacity: 0, y: 24, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.92 }}
          transition={{ type: "spring", stiffness: 380, damping: 28 }}
          whileTap={reduceMotion ? undefined : { scale: 0.96 }}
          className="fixed inset-x-5 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 mx-auto flex h-14 w-full max-w-md items-center justify-between rounded-full bg-accent px-6 text-base font-bold text-accent-foreground shadow-cta focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:inset-x-auto sm:right-6 sm:mx-0 sm:w-80"
        >
          <span className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5" aria-hidden />
            View cart
            <span className="grid h-6 min-w-6 place-items-center rounded-full bg-foreground/15 px-1.5 text-xs tabular-nums">
              {itemCount}
            </span>
          </span>
          <span className="tabular-nums">{centsToCurrency(totalCents)}</span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}
