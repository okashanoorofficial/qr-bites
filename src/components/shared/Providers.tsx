"use client";

import type { ReactNode } from "react";
import { Toaster } from "sonner";

import { CartProvider } from "@/context/CartContext";

/**
 * Client providers for the whole app: the cart (needed by every customer
 * table page) and Sonner toasts (needed by kitchen + admin feedback).
 * Server Components render inside this wrapper from the root layout.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      {children}
      <Toaster
        position="bottom-center"
        richColors={false}
        closeButton={false}
        toastOptions={{
          style: {
            background: "rgb(var(--card))",
            color: "rgb(var(--foreground))",
            border: "1px solid rgb(var(--border))",
            borderRadius: "1rem",
            fontWeight: 700,
          },
        }}
      />
    </CartProvider>
  );
}
