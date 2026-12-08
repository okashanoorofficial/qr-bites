"use client";

import { useEffect } from "react";

/**
 * Last-resort error page. It must render its own <html>/<body> because it
 * replaces the root layout entirely when the layout itself fails.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          fontFamily: "system-ui, sans-serif",
          background: "#F8F9FA",
          color: "#2D2340",
          padding: "1.5rem",
          textAlign: "center",
        }}
      >
        <main style={{ maxWidth: "26rem" }}>
          <h1 style={{ fontSize: "1.75rem", margin: "0 0 0.75rem" }}>
            Something went seriously wrong
          </h1>
          <p style={{ lineHeight: 1.6, color: "#6E6485" }}>
            QR Bites hit an unexpected error. Reloading usually clears it —
            if it keeps happening, please tell a member of staff.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: "1.25rem",
              border: 0,
              borderRadius: "999px",
              padding: "0.75rem 1.75rem",
              background: "#C293F1",
              color: "#2D2340",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
