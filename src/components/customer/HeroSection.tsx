"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ChefHat } from "lucide-react";

interface HeroSectionProps {
  tableNumber: number;
  tableLabel: string | null;
}

/**
 * The first screen a diner sees after scanning the table QR code.
 * Deliberately compact: one breath to confirm "right table, right menu",
 * then straight to the food.
 */
export function HeroSection({ tableNumber, tableLabel }: HeroSectionProps) {
  const reduceMotion = useReducedMotion() ?? false;
  const tableName = tableLabel ?? `Table ${tableNumber}`;

  return (
    <motion.header
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 220, damping: 26 }}
      className="relative overflow-hidden rounded-card bg-card px-6 py-8 shadow-soft sm:px-8"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(28rem_16rem_at_85%_-20%,rgb(var(--primary)/0.30),transparent_65%),radial-gradient(22rem_14rem_at_-10%_110%,rgb(var(--secondary)/0.38),transparent_65%)]"
      />

      <div className="relative flex flex-wrap items-center gap-5">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-md shadow-primary/40">
          <ChefHat className="h-7 w-7" aria-hidden />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary">
            QR Bites
          </p>
          <h1 className="mt-1 text-3xl font-bold leading-tight text-foreground sm:text-4xl">
            {tableName}
          </h1>
          <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
            Scan, order, relax. Your ticket goes straight to the kitchen —
            no waiting for a waiter to notice you.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full bg-secondary/60 px-4 py-2 text-xs font-bold text-secondary-foreground">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-secondary-foreground opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-secondary-foreground" />
          </span>
          Kitchen is live
        </div>
      </div>
    </motion.header>
  );
}
