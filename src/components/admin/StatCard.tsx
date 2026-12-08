import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type StatTone = "primary" | "secondary" | "accent" | "muted";

const TONE_CLASSES: Record<StatTone, string> = {
  primary: "bg-primary/15 text-primary",
  secondary: "bg-secondary/40 text-secondary-foreground",
  accent: "bg-accent/15 text-accent",
  muted: "bg-muted text-muted-foreground",
};

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone?: StatTone;
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "primary",
}: StatCardProps) {
  return (
    <div className="rounded-card bg-card p-5 shadow-lg shadow-primary/10">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-foreground">
            {value}
          </p>
          {hint ? (
            <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
          ) : null}
        </div>

        <div
          className={cn(
            "grid h-11 w-11 shrink-0 place-items-center rounded-2xl",
            TONE_CLASSES[tone],
          )}
        >
          <Icon className="h-5 w-5" aria-hidden />
        </div>
      </div>
    </div>
  );
}
