"use client";

import { useEffect } from "react";

import { ErrorState } from "@/components/shared/ErrorState";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin page failed:", error);
  }, [error]);

  return (
    <ErrorState
      title="This admin page could not load"
      message="Something went wrong while reading the database. Try again — if it persists, check that the server is running and the database has been migrated and seeded."
      onRetry={reset}
    />
  );
}
