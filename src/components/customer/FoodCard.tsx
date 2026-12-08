"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "framer-motion";
import { Check, Plus, UtensilsCrossed } from "lucide-react";

import { centsToCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { MenuItemDTO } from "@/types";

interface FoodCardProps {
  item: MenuItemDTO;
  quantityInCart: number;
  onAdd: (item: MenuItemDTO) => void;
  /** Grid position. Drives the entrance stagger and image priority. */
  index?: number;
}

const SNAPPY: Transition = { type: "spring", stiffness: 520, damping: 24, mass: 0.7 };
const LABEL_EXIT: Transition = { duration: 0.1 };
const CONFIRM_MS = 1100;
const STAGGER_CAP = 8;
const STAGGER_STEP_S = 0.045;

const entranceTransition = (index: number, reduceMotion: boolean): Transition => ({
  type: "spring",
  stiffness: 260,
  damping: 26,
  delay: reduceMotion ? 0 : Math.min(index, STAGGER_CAP) * STAGGER_STEP_S,
});

export const FoodCard = memo(function FoodCard({
  item,
  quantityInCart,
  onAdd,
  index = 0,
}: FoodCardProps) {
  const reduceMotion = useReducedMotion() ?? false;
  const [confirmed, setConfirmed] = useState(false);
  const [burstId, setBurstId] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const confirmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const available = item.isAvailable;

  useEffect(
    () => () => {
      if (confirmTimer.current) clearTimeout(confirmTimer.current);
    },
    [],
  );

  const handleAdd = useCallback((): void => {
    onAdd(item);
    setBurstId((id) => id + 1);
    setConfirmed(true);
    if (confirmTimer.current) clearTimeout(confirmTimer.current);
    confirmTimer.current = setTimeout(() => setConfirmed(false), CONFIRM_MS);
    if ("vibrate" in navigator) navigator.vibrate(12);
  }, [item, onAdd]);

  return (
    <motion.article
      layout="position"
      initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={entranceTransition(index, reduceMotion)}
      className="group relative flex h-full flex-col rounded-card bg-card p-2.5 shadow-lg shadow-primary/10"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-[14px] bg-muted">
        {item.imageUrl && !imageFailed ? (
          <Image
            src={item.imageUrl}
            alt={item.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            priority={index < 2}
            onError={() => setImageFailed(true)}
            className={cn(
              "object-cover transition-transform duration-500 ease-out group-hover:scale-105",
              !available && "grayscale",
            )}
          />
        ) : (
          <div className="grid h-full w-full place-items-center bg-gradient-to-br from-primary/25 via-muted to-secondary/40">
            <UtensilsCrossed className="h-8 w-8 text-primary" aria-hidden />
          </div>
        )}

        {!available && (
          <div className="absolute inset-0 grid place-items-center bg-foreground/35">
            <span className="rounded-full bg-card px-3 py-1 text-xs font-bold text-foreground">
              Sold out
            </span>
          </div>
        )}

        <AnimatePresence>
          {quantityInCart > 0 && (
            <motion.span
              key="qty-badge"
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0 }}
              transition={SNAPPY}
              className="absolute right-2 top-2 grid h-7 min-w-7 place-items-center overflow-hidden rounded-full bg-secondary px-2 text-xs font-bold text-secondary-foreground shadow-md shadow-secondary/50"
              aria-label={`${quantityInCart} in cart`}
            >
              <motion.span
                key={quantityInCart}
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 0, opacity: 1 }}
                transition={SNAPPY}
                className="tabular-nums"
              >
                {quantityInCart}
              </motion.span>
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="flex flex-1 flex-col px-1.5 pb-1 pt-3">
        <h3 className="line-clamp-1 text-[15px] font-bold leading-snug text-foreground">
          {item.name}
        </h3>
        {item.description && (
          <p className="mt-1 line-clamp-2 text-xs leading-snug text-muted-foreground">
            {item.description}
          </p>
        )}

        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <span className="text-lg font-bold tabular-nums text-foreground">
            {centsToCurrency(item.priceCents)}
          </span>

          <div className="relative">
            {!reduceMotion && burstId > 0 && (
              <motion.span
                key={burstId}
                aria-hidden
                initial={{ opacity: 0, y: 6, scale: 0.6 }}
                animate={{
                  opacity: [0, 1, 1, 0],
                  y: [6, -6, -20, -30],
                  scale: [0.6, 1.15, 1, 1],
                }}
                transition={{ duration: 0.75, times: [0, 0.2, 0.7, 1], ease: "easeOut" }}
                className="pointer-events-none absolute -top-2 right-3 rounded-full bg-secondary px-2 py-0.5 text-xs font-bold text-secondary-foreground shadow-md shadow-secondary/50"
              >
                +1
              </motion.span>
            )}

            <motion.button
              type="button"
              onClick={handleAdd}
              disabled={!available}
              aria-label={`Add ${item.name} to cart`}
              whileTap={reduceMotion || !available ? undefined : { scale: 0.88 }}
              whileHover={reduceMotion || !available ? undefined : { scale: 1.05 }}
              transition={SNAPPY}
              className={cn(
                "relative flex h-11 min-w-[5.5rem] items-center justify-center rounded-full px-4 text-sm font-bold",
                "transition-colors duration-200",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                confirmed
                  ? "bg-secondary text-secondary-foreground shadow-md shadow-secondary/50"
                  : "bg-accent text-accent-foreground shadow-cta",
                "disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none",
              )}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={confirmed ? "added" : "idle"}
                  className="flex items-center gap-1.5"
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.6, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={
                    reduceMotion
                      ? undefined
                      : { opacity: 0, scale: 0.6, y: -6, transition: LABEL_EXIT }
                  }
                  transition={SNAPPY}
                >
                  {confirmed ? (
                    <Check className="h-4 w-4" strokeWidth={3} aria-hidden />
                  ) : (
                    <Plus className="h-4 w-4" strokeWidth={3} aria-hidden />
                  )}
                  {confirmed ? "Added" : "Add"}
                </motion.span>
              </AnimatePresence>
            </motion.button>
          </div>
        </div>
      </div>

      <span className="sr-only" role="status" aria-live="polite">
        {confirmed ? `${item.name} added to cart` : ""}
      </span>
    </motion.article>
  );
});
