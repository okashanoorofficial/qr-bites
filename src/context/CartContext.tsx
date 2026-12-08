"use client";

import {
  createContext,
  useCallback,
  useMemo,
  useReducer,
  type ReactNode,
} from "react";

import type { CartLine, MenuItemDTO } from "@/types";

/** Internal context shape. Components should consume it through `useCart()` in `src/hooks/useCart.ts`. */
export interface CartContextValue {
  lines: ReadonlyArray<CartLine>;
  itemCount: number;
  totalCents: number;
  addItem: (item: MenuItemDTO) => void;
  setQuantity: (menuItemId: string, quantity: number) => void;
  clear: () => void;
}

export const CartContext = createContext<CartContextValue | null>(null);

type CartAction =
  | { type: "ADD"; item: MenuItemDTO }
  | { type: "SET_QUANTITY"; menuItemId: string; quantity: number }
  | { type: "CLEAR" };

function cartReducer(lines: CartLine[], action: CartAction): CartLine[] {
  switch (action.type) {
    case "ADD": {
      const existing = lines.find(
        (line) => line.menuItemId === action.item.id,
      );

      if (!existing) {
        return [
          ...lines,
          {
            menuItemId: action.item.id,
            name: action.item.name,
            priceCents: action.item.priceCents,
            imageUrl: action.item.imageUrl,
            quantity: 1,
          },
        ];
      }

      return lines.map((line) =>
        line.menuItemId === action.item.id
          ? { ...line, quantity: line.quantity + 1 }
          : line,
      );
    }
    case "SET_QUANTITY": {
      // Quantity <= 0 removes the line — the cart UI relies on this for its minus/trash button.
      if (action.quantity <= 0) {
        return lines.filter((line) => line.menuItemId !== action.menuItemId);
      }

      return lines.map((line) =>
        line.menuItemId === action.menuItemId
          ? { ...line, quantity: action.quantity }
          : line,
      );
    }
    case "CLEAR":
      return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, dispatch] = useReducer(cartReducer, []);

  // Referentially stable callbacks: FoodCard is memoized and compares `onAdd` by reference.
  const addItem = useCallback((item: MenuItemDTO): void => {
    dispatch({ type: "ADD", item });
  }, []);

  const setQuantity = useCallback(
    (menuItemId: string, quantity: number): void => {
      dispatch({ type: "SET_QUANTITY", menuItemId, quantity });
    },
    [],
  );

  const clear = useCallback((): void => {
    dispatch({ type: "CLEAR" });
  }, []);

  const value = useMemo<CartContextValue>(() => {
    const itemCount = lines.reduce((count, line) => count + line.quantity, 0);
    const totalCents = lines.reduce(
      (total, line) => total + line.priceCents * line.quantity,
      0,
    );

    return { lines, itemCount, totalCents, addItem, setQuantity, clear };
  }, [lines, addItem, setQuantity, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
