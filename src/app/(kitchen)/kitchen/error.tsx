"use client";

import { useEffect } from "react";

import { ErrorState } from "@/components/shared/ErrorState";

export default function KitchenError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Kitchen page failed:", error);
  }, [error]);

  return (
    <ErrorState
      title="The kitchen board could not load"
      message="Check that the server and database are running, then try again. New orders keep arriving in the database either way."
      onRetry={reset}
    />
  );
}
