"use client";

import { forwardRef, useCallback, useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  AnimatePresence,
  motion,
  useDragControls,
  useReducedMotion,
  type PanInfo,
  type Transition,
} from "framer-motion";
import { Loader2, Minus, Plus, ShoppingBag, Trash2, UtensilsCrossed, X } from "lucide-react";
import { toast } from "sonner";

import { placeOrder } from "@/actions/order.actions";
import { OrderSuccess } from "@/components/customer/OrderSuccess";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetDescription,
  SheetPortal,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useCart } from "@/hooks/useCart";
import { centsToCurrency } from "@/lib/format";
import type { CartLine, PlacedOrder } from "@/types";

type Phase = "review" | "submitting" | "success";

const MAX_QUANTITY_PER_LINE = 20;
const NOTE_MAX_LENGTH = 200;
const DISMISS_DISTANCE_PX = 120;
const DISMISS_VELOCITY_PX_PER_S = 600;

// Damping ratio ~0.83: roughly 5px of overshoot. The sheet's ::after filler covers the gap it opens.
const SHEET_SPRING: Transition = { type: "spring", damping: 28, stiffness: 320, mass: 0.9 };
const SHEET_EXIT: Transition = { type: "tween", ease: [0.32, 0.72, 0, 1], duration: 0.28 };
const SNAPPY: Transition = { type: "spring", stiffness: 520, damping: 26, mass: 0.7 };
const REDUCED: Transition = { duration: 0.01 };

const BRAND_TOKENS = [
  { token: "--primary", fallback: "#C293F1" },
  { token: "--secondary", fallback: "#A8E6CF" },
  { token: "--accent", fallback: "#FF6B6B" },
] as const;

function channelsToHex(channels: string): string | null {
  const parts = channels.trim().split(/\s+/).map(Number);
  const valid =
    parts.length === 3 && parts.every((n) => Number.isInteger(n) && n >= 0 && n <= 255);
  return valid ? `#${parts.map((n) => n.toString(16).padStart(2, "0")).join("")}` : null;
}

/** canvas-confetti only takes hex, so the CSS channel triplets are converted. globals.css stays the single source of truth. */
function readBrandPalette(): string[] {
  const styles = getComputedStyle(document.documentElement);
  return BRAND_TOKENS.map(
    ({ token, fallback }) => channelsToHex(styles.getPropertyValue(token)) ?? fallback,
  );
}

async function launchConfetti(): Promise<void> {
  try {
    const { default: confetti } = await import("canvas-confetti");
    const shared = {
      colors: [...readBrandPalette(), "#FFFFFF"],
      zIndex: 9999,
      ticks: 220,
      gravity: 1.05,
      disableForReducedMotion: true,
    };

    confetti({ ...shared, particleCount: 90, spread: 75, startVelocity: 48, origin: { x: 0.5, y: 0.78 } });
    window.setTimeout(() => {
      confetti({ ...shared, particleCount: 55, angle: 60, spread: 62, startVelocity: 55, origin: { x: 0, y: 0.85 } });
      confetti({ ...shared, particleCount: 55, angle: 120, spread: 62, startVelocity: 55, origin: { x: 1, y: 0.85 } });
    }, 180);
  } catch (error: unknown) {
    console.warn("Confetti failed to load", error);
  }
}

/* ------------------------------ Step button ------------------------------ */

interface StepButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}

function StepButton({ label, onClick, disabled, children }: StepButtonProps) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      whileTap={{ scale: 0.82 }}
      transition={SNAPPY}
      className="grid h-9 w-9 place-items-center rounded-full bg-muted text-foreground transition-colors hover:bg-primary/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
    >
      {children}
    </motion.button>
  );
}

/* ------------------------------- Line row -------------------------------- */

interface CartLineRowProps {
  line: CartLine;
  disabled: boolean;
  onQuantityChange: (menuItemId: string, quantity: number) => void;
}

// forwardRef is required: AnimatePresence mode="popLayout" measures its direct children by ref.
const CartLineRow = forwardRef<HTMLLIElement, CartLineRowProps>(function CartLineRow(
  { line, disabled, onQuantityChange },
  ref,
) {
  const isLastUnit = line.quantity === 1;
  const atMax = line.quantity >= MAX_QUANTITY_PER_LINE;

  return (
    <motion.li
      ref={ref}
      layout
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, x: -24 }}
      transition={SNAPPY}
      className="flex items-center gap-3 rounded-[20px] bg-muted/60 p-2.5"
    >
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-card">
        {line.imageUrl ? (
          <Image src={line.imageUrl} alt="" fill sizes="64px" className="object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center bg-gradient-to-br from-primary/25 to-secondary/40">
            <UtensilsCrossed className="h-6 w-6 text-primary" aria-hidden />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-foreground">{line.name}</p>
        <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
          {centsToCurrency(line.priceCents)} each
        </p>

        <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-card p-0.5 shadow-sm shadow-primary/10">
          <StepButton
            label={isLastUnit ? `Remove ${line.name}` : `Decrease ${line.name}`}
            disabled={disabled}
            onClick={() => onQuantityChange(line.menuItemId, line.quantity - 1)}
          >
            {isLastUnit ? (
              <Trash2 className="h-4 w-4 text-destructive" aria-hidden />
            ) : (
              <Minus className="h-4 w-4" aria-hidden />
            )}
          </StepButton>

          <span
            className="relative grid h-9 w-7 place-items-center overflow-hidden text-sm font-bold tabular-nums"
            aria-live="polite"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={line.quantity}
                initial={{ y: 12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -12, opacity: 0 }}
                transition={SNAPPY}
              >
                {line.quantity}
              </motion.span>
            </AnimatePresence>
          </span>

          <StepButton
            label={`Increase ${line.name}`}
            disabled={disabled || atMax}
            onClick={() => onQuantityChange(line.menuItemId, line.quantity + 1)}
          >
            <Plus className="h-4 w-4" aria-hidden />
          </StepButton>
        </div>
      </div>

      <p className="self-start pt-1 text-sm font-bold tabular-nums text-foreground">
        {centsToCurrency(line.priceCents * line.quantity)}
      </p>
    </motion.li>
  );
});

/* ------------------------------ Review panel ----------------------------- */

interface ReviewPanelProps {
  lines: ReadonlyArray<CartLine>;
  totalCents: number;
  note: string;
  isSubmitting: boolean;
  onNoteChange: (value: string) => void;
  onQuantityChange: (menuItemId: string, quantity: number) => void;
  onSubmit: () => void;
}

function ReviewPanel({
  lines,
  totalCents,
  note,
  isSubmitting,
  onNoteChange,
  onQuantityChange,
  onSubmit,
}: ReviewPanelProps) {
  return (
    <motion.div
      className="flex min-h-0 flex-1 flex-col"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
    >
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">
        <ul className="relative space-y-3">
          <AnimatePresence initial={false} mode="popLayout">
            {lines.map((line) => (
              <CartLineRow
                key={line.menuItemId}
                line={line}
                disabled={isSubmitting}
                onQuantityChange={onQuantityChange}
              />
            ))}
          </AnimatePresence>
        </ul>

        <label htmlFor="order-note" className="mt-5 block text-sm font-bold text-foreground">
          Anything we should know?
        </label>
        <Textarea
          id="order-note"
          value={note}
          onChange={(event) => onNoteChange(event.target.value.slice(0, NOTE_MAX_LENGTH))}
          placeholder="Allergies, no onions, extra napkins"
          maxLength={NOTE_MAX_LENGTH}
          rows={2}
          disabled={isSubmitting}
          className="mt-2 min-h-0 resize-none rounded-2xl border-transparent bg-muted"
        />
        <p className="mt-1 text-right text-xs tabular-nums text-muted-foreground">
          {note.length}/{NOTE_MAX_LENGTH}
        </p>
      </div>

      <footer className="relative z-10 shrink-0 bg-card px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 shadow-[0_-12px_24px_-16px_rgb(var(--primary)/0.35)]">
        <div className="mb-3 flex items-baseline justify-between">
          <span className="text-sm font-bold text-muted-foreground">Total</span>
          <span className="text-2xl font-bold tabular-nums text-foreground">
            {centsToCurrency(totalCents)}
          </span>
        </div>

        <Button
          type="button"
          onClick={onSubmit}
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className="h-14 w-full rounded-2xl bg-accent text-base font-bold text-accent-foreground shadow-cta transition-transform hover:bg-accent/90 active:scale-[0.98] disabled:opacity-90"
        >
          <AnimatePresence mode="wait" initial={false}>
            {isSubmitting ? (
              <motion.span
                key="sending"
                className="flex items-center gap-2"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8, transition: { duration: 0.1 } }}
                transition={SNAPPY}
              >
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                Sending to the kitchen
              </motion.span>
            ) : (
              <motion.span
                key="idle"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8, transition: { duration: 0.1 } }}
                transition={SNAPPY}
              >
                Place Order
              </motion.span>
            )}
          </AnimatePresence>
        </Button>
      </footer>
    </motion.div>
  );
}

/* --------------------------------- Empty --------------------------------- */

function EmptyCart() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={SNAPPY}
      className="flex flex-col items-center px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-6 text-center"
    >
      <div className="grid h-20 w-20 place-items-center rounded-full bg-primary/20">
        <ShoppingBag className="h-9 w-9 text-primary" aria-hidden />
      </div>
      <h3 className="mt-4 text-lg font-bold text-foreground">Your cart is empty</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Add a few favorites and they will show up here.
      </p>
      <SheetClose asChild>
        <Button
          type="button"
          className="mt-5 h-12 rounded-2xl bg-primary px-8 font-bold text-primary-foreground hover:bg-primary/90"
        >
          Browse the menu
        </Button>
      </SheetClose>
    </motion.div>
  );
}

/* --------------------------------- Sheet --------------------------------- */

interface CartSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tableId: string;
  tableNumber: number;
}

export function CartSheet({ open, onOpenChange, tableId, tableNumber }: CartSheetProps) {
  const { lines, itemCount, totalCents, setQuantity, clear } = useCart();
  const reduceMotion = useReducedMotion() ?? false;
  const dragControls = useDragControls();

  const [phase, setPhase] = useState<Phase>("review");
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const [note, setNote] = useState("");

  // Warm the confetti chunk while the person reads their cart so the first burst is instant.
  useEffect(() => {
    if (open) void import("canvas-confetti");
  }, [open]);

  const requestClose = useCallback((): void => {
    if (phase === "submitting") return;
    onOpenChange(false);
  }, [phase, onOpenChange]);

  const handleOpenChange = useCallback(
    (next: boolean): void => {
      if (next) onOpenChange(true);
      else requestClose();
    },
    [onOpenChange, requestClose],
  );

  const handleExitComplete = useCallback((): void => {
    if (phase !== "success") return;
    setPhase("review");
    setPlaced(null);
  }, [phase]);

  const handleDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo): void => {
      if (info.offset.y > DISMISS_DISTANCE_PX || info.velocity.y > DISMISS_VELOCITY_PX_PER_S) {
        requestClose();
      }
    },
    [requestClose],
  );

  const handlePlaceOrder = useCallback(async (): Promise<void> => {
    if (phase !== "review" || lines.length === 0) return;
    setPhase("submitting");

    try {
      const trimmedNote = note.trim();
      const result = await placeOrder({
        tableId,
        note: trimmedNote === "" ? undefined : trimmedNote,
        items: lines.map(({ menuItemId, quantity }) => ({ menuItemId, quantity })),
      });

      if (!result.ok) {
        toast.error(result.error);
        setPhase("review");
        return;
      }

      setPlaced(result.data);
      setNote("");
      clear();
      setPhase("success");
      if ("vibrate" in navigator) navigator.vibrate([18, 40, 18]);
      void launchConfetti();
    } catch {
      toast.error("Could not reach the kitchen. Check your connection and try again.");
      setPhase("review");
    }
  }, [phase, lines, note, tableId, clear]);

  const title = phase === "success" ? "Order placed" : "Your order";
  const description =
    phase === "success" || itemCount === 0
      ? `Table ${tableNumber}`
      : `Table ${tableNumber} · ${itemCount} ${itemCount === 1 ? "item" : "items"}`;

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <AnimatePresence onExitComplete={handleExitComplete}>
        {open && (
          <SheetPortal key="cart-sheet" forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-foreground/30 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              />
            </DialogPrimitive.Overlay>

            <DialogPrimitive.Content asChild forceMount>
              <motion.div
                className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[88dvh] w-full max-w-lg flex-col rounded-t-card bg-card shadow-sheet outline-none after:absolute after:inset-x-0 after:top-full after:h-24 after:bg-card"
                initial={{ y: "100%" }}
                animate={{ y: 0, transition: reduceMotion ? REDUCED : SHEET_SPRING }}
                exit={{ y: "100%", transition: reduceMotion ? REDUCED : SHEET_EXIT }}
                drag={phase === "submitting" ? false : "y"}
                dragListener={false}
                dragControls={dragControls}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 0.6 }}
                onDragEnd={handleDragEnd}
              >
                <div
                  onPointerDown={(event) => dragControls.start(event)}
                  className="flex shrink-0 cursor-grab touch-none justify-center pb-3 pt-3 active:cursor-grabbing"
                  aria-hidden
                >
                  <span className="h-1.5 w-12 rounded-full bg-primary/50" />
                </div>

                <div className="flex shrink-0 items-start justify-between px-5 pb-3">
                  <div>
                    <SheetTitle className="text-xl font-bold text-foreground">{title}</SheetTitle>
                    <SheetDescription className="mt-0.5 text-sm text-muted-foreground">
                      {description}
                    </SheetDescription>
                  </div>
                  <SheetClose asChild>
                    <button
                      type="button"
                      aria-label="Close cart"
                      disabled={phase === "submitting"}
                      className="grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground transition-colors hover:bg-primary/25 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                    >
                      <X className="h-5 w-5" aria-hidden />
                    </button>
                  </SheetClose>
                </div>

                <AnimatePresence mode="wait" initial={false}>
                  {phase === "success" && placed ? (
                    <OrderSuccess
                      key="success"
                      order={placed}
                      tableNumber={tableNumber}
                      onDone={requestClose}
                    />
                  ) : lines.length === 0 ? (
                    <EmptyCart key="empty" />
                  ) : (
                    <ReviewPanel
                      key="review"
                      lines={lines}
                      totalCents={totalCents}
                      note={note}
                      isSubmitting={phase === "submitting"}
                      onNoteChange={setNote}
                      onQuantityChange={setQuantity}
                      onSubmit={handlePlaceOrder}
                    />
                  )}
                </AnimatePresence>
              </motion.div>
            </DialogPrimitive.Content>
          </SheetPortal>
        )}
      </AnimatePresence>
    </Sheet>
  );
}
