"use client";

import { useEffect } from "react";

import { ErrorState } from "@/components/shared/ErrorState";

export default function CustomerTableError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Customer table page failed:", error);
  }, [error]);

  return (
    <ErrorState
      title="The menu could not load"
      message="Your connection may have hiccupped. Tap try again — your cart is safe either way."
      onRetry={reset}
    />
  );
}
