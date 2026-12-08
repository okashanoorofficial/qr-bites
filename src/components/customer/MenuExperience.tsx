"use client";

import { useMemo, useState } from "react";

import { CartSheet } from "@/components/customer/CartSheet";
import { FloatingCartButton } from "@/components/customer/FloatingCartButton";
import { FoodGrid } from "@/components/customer/FoodGrid";
import { HeroSection } from "@/components/customer/HeroSection";
import { useCart } from "@/hooks/useCart";
import type { CategoryDTO, MenuItemDTO } from "@/types";

interface MenuExperienceProps {
  tableId: string;
  tableNumber: number;
  tableLabel: string | null;
  categories: CategoryDTO[];
  items: MenuItemDTO[];
}

/**
 * Client island for the customer menu: category state lives here, the cart
 * lives in CartProvider, and everything interactive hangs off those two.
 * Items and categories arrive as plain DTOs from the server page.
 */
export function MenuExperience({
  tableId,
  tableNumber,
  tableLabel,
  categories,
  items,
}: MenuExperienceProps) {
  const { lines, addItem } = useCart();
  const [cartOpen, setCartOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>(
    categories[0]?.id ?? "",
  );

  const cartItems = useMemo<Record<string, number>>(() => {
    const record: Record<string, number> = {};

    for (const line of lines) {
      record[line.menuItemId] = line.quantity;
    }

    return record;
  }, [lines]);

  return (
    <div className="mx-auto w-full max-w-5xl px-5 pb-36 pt-6">
      <HeroSection tableNumber={tableNumber} tableLabel={tableLabel} />

      <div className="mt-6">
        <FoodGrid
          items={items}
          categories={categories}
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
          cartItems={cartItems}
          onAddToCart={addItem}
        />
      </div>

      <FloatingCartButton open={cartOpen} onOpenChange={setCartOpen} />
      <CartSheet
        open={cartOpen}
        onOpenChange={setCartOpen}
        tableId={tableId}
        tableNumber={tableNumber}
      />
    </div>
  );
}
