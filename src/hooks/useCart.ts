"use client";

import { useContext } from "react";

import { CartContext, type CartContextValue } from "@/context/CartContext";

export type UseCart = CartContextValue;

/**
 * The only supported way for components to read the cart.
 * Throws during development if a component is rendered outside `<CartProvider>`,
 * which surfaces wiring mistakes immediately instead of showing an empty cart.
 */
export function useCart(): UseCart {
  const cart = useContext(CartContext);

  if (!cart) {
    throw new Error("useCart must be used within a CartProvider.");
  }

  return cart;
}
