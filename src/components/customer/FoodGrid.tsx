"use client";

import { memo, useMemo } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "framer-motion";

import { CategoryPills } from "@/components/customer/CategoryPills";
import { FoodCard } from "@/components/customer/FoodCard";
import type { MenuItemDTO } from "@/types";

interface Category {
  id: string;
  name: string;
  emoji?: string | null;
}

interface FoodGridProps {
  items: MenuItemDTO[];
  categories: Category[];
  activeCategory: string;
  onSelectCategory: (id: string) => void;
  cartItems: Record<string, number>;
  onAddToCart: (item: MenuItemDTO) => void;
}

const GRID_TRANSITION = {
  type: "spring" as const,
  stiffness: 300,
  damping: 30,
  mass: 0.8,
};

export const FoodGrid = memo(function FoodGrid({
  items,
  categories,
  activeCategory,
  onSelectCategory,
  cartItems,
  onAddToCart,
}: FoodGridProps) {
  const reduceMotion = useReducedMotion() ?? false;

  const filteredItems = useMemo(
    () =>
      items.filter(
        (item) => item.categoryId === activeCategory,
      ),
    [items, activeCategory],
  );

  return (
    <section className="relative">
      <div className="sticky top-0 z-30 -mx-5 border-b border-border/60 bg-background/85 backdrop-blur-xl">
        <CategoryPills
          categories={categories}
          activeId={activeCategory}
          onSelect={onSelectCategory}
        />
      </div>

      {filteredItems.length === 0 ? (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-20 text-center"
        >
          <div className="grid h-16 w-16 place-items-center rounded-full bg-primary/15 text-3xl">
            🍽️
          </div>

          <h3 className="mt-4 text-lg font-bold text-foreground">
            Nothing on the menu yet
          </h3>

          <p className="mt-1 max-w-xs text-sm text-muted-foreground">
            Check back soon. We&apos;re preparing something delicious.
          </p>
        </motion.div>
      ) : (
        <motion.div
          layout
          className="grid grid-cols-2 gap-3 pb-8 pt-4 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
          transition={reduceMotion ? { duration: 0.01 } : GRID_TRANSITION}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {filteredItems.map((item, index) => (
              <motion.div
                key={item.id}
                layout
                initial={
                  reduceMotion
                    ? false
                    : { opacity: 0, y: 16, scale: 0.96 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.94, y: 8 }
                }
                transition={
                  reduceMotion
                    ? { duration: 0.01 }
                    : {
                        ...GRID_TRANSITION,
                        delay: Math.min(index, 8) * 0.035,
                      }
                }
                className="min-w-0"
              >
                <FoodCard
                  item={item}
                  quantityInCart={cartItems[item.id] ?? 0}
                  onAdd={onAddToCart}
                  index={index}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </section>
  );
});
