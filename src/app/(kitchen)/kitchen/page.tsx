"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChefHat } from "lucide-react";

import { KanbanBoard } from "@/components/kitchen/KanbanBoard";
import { SoundToggle } from "@/components/kitchen/SoundToggle";
import { useDingSound } from "@/hooks/useDingSound";
import { useKitchenOrders } from "@/hooks/useKitchenOrders";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types";

export default function KitchenPage() {
  const {
    orders,
    isLoading,
    isConnected,
    moveOrderStatus,
  } = useKitchenOrders();

  const { playDing } = useDingSound();

  const [isMuted, setIsMuted] = useState(false);
  const previousOrderCountRef = useRef<number | null>(null);

  // Ding only when the board genuinely grows — not on the first snapshot,
  // and not when a ticket merely moves columns.
  useEffect(() => {
    const previousCount = previousOrderCountRef.current;

    if (previousCount !== null && orders.length > previousCount && !isMuted) {
      playDing();
    }

    previousOrderCountRef.current = orders.length;
  }, [orders.length, isMuted, playDing]);

  const handleMoveStatus = useCallback(
    async (orderId: string, newStatus: OrderStatus) => {
      await moveOrderStatus(orderId, newStatus);
    },
    [moveOrderStatus],
  );

  return (
    <main className="min-h-screen bg-background px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1800px] space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-primary">
              <ChefHat className="h-6 w-6" aria-hidden="true" />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Kitchen Display
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Live order management
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2">
              <span
                className={cn(
                  "h-2.5 w-2.5 rounded-full",
                  isConnected ? "bg-secondary" : "bg-accent",
                )}
              />
              <span className="text-xs font-bold text-muted-foreground">
                {isConnected ? "Live connection" : "Reconnecting"}
              </span>
            </div>

            <SoundToggle
              muted={isMuted}
              onToggle={() => setIsMuted((current) => !current)}
            />
          </div>
        </header>

        <section aria-label="Kitchen orders">
          <KanbanBoard
            orders={orders}
            isConnected={isConnected}
            isLoading={isLoading}
            onMoveStatus={handleMoveStatus}
          />
        </section>
      </div>
    </main>
  );
}
