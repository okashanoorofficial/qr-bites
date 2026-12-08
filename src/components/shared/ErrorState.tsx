"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

interface ErrorStateProps {
  title?: string;
  message?: string;
  /** Wire this to the route's `reset()` so the segment remounts without a full reload. */
  onRetry?: () => void;
  homeHref?: string;
}

export function ErrorState({
  title = "Something went wrong",
  message = "This page could not be loaded. Please try again — if the problem persists, let a member of staff know.",
  onRetry,
  homeHref = "/",
}: ErrorStateProps) {
  return (
    <main className="mx-auto flex min-h-[60dvh] w-full max-w-md flex-col items-center justify-center px-5 py-16 text-center">
      <div className="grid h-16 w-16 place-items-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangle className="h-7 w-7" aria-hidden />
      </div>

      <h1 className="mt-5 text-2xl font-bold text-foreground">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {message}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {onRetry ? (
          <Button type="button" onClick={onRetry}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            Try again
          </Button>
        ) : null}
        <Button type="button" variant="outline" asChild>
          <Link href={homeHref}>Back to start</Link>
        </Button>
      </div>
    </main>
  );
}
