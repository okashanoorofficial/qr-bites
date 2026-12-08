"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

import { formatElapsedTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const WARNING_SECONDS = 10 * 60;
const URGENT_SECONDS = 15 * 60;

/**
 * Elapsed time since the ticket last changed status.
 * Ticks every second locally; no server round-trip needed.
 */
export function OrderTimer({ createdAt }: { createdAt: string }) {
  const [elapsed, setElapsed] = useState(() => formatElapsedTime(createdAt));

  useEffect(() => {
    const update = (): void => {
      setElapsed(formatElapsedTime(createdAt));
    };

    update();

    const interval = window.setInterval(update, 1000);

    return () => window.clearInterval(interval);
  }, [createdAt]);

  const totalSeconds = Math.max(
    0,
    Math.floor((Date.now() - new Date(createdAt).getTime()) / 1000),
  );

  const isUrgent = totalSeconds >= URGENT_SECONDS;
  const isWarning = totalSeconds >= WARNING_SECONDS;

  return (
    <div
      className={cn(
        "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold tabular-nums",
        isUrgent
          ? "bg-destructive/10 text-destructive"
          : isWarning
            ? "bg-accent/15 text-foreground"
            : "bg-muted text-muted-foreground",
      )}
      aria-label={`Order elapsed time: ${elapsed}`}
    >
      <Clock className="h-3.5 w-3.5" aria-hidden />
      {elapsed}
    </div>
  );
}
