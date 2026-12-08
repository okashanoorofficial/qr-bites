"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface Category {
  id: string;
  name: string;
  emoji?: string | null;
}

interface CategoryPillsProps {
  categories: Category[];
  activeId: string;
  onSelect: (id: string) => void;
}

export function CategoryPills({
  categories,
  activeId,
  onSelect,
}: CategoryPillsProps) {
  const reduceMotion = useReducedMotion() ?? false;

  return (
    <nav
      aria-label="Menu categories"
      className="scrollbar-none flex w-full items-center gap-2 overflow-x-auto px-5 py-3"
    >
      {categories.map((category) => {
        const isActive = activeId === category.id;

        return (
          <button
            key={category.id}
            type="button"
            onClick={() => onSelect(category.id)}
            aria-pressed={isActive}
            className={cn(
              "relative isolate shrink-0 overflow-hidden rounded-full px-5 py-2.5",
              "text-sm font-bold transition-colors duration-200",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              isActive
                ? "text-primary-foreground"
                : "bg-card/80 text-muted-foreground hover:bg-primary/10 hover:text-foreground",
            )}
          >
            {isActive && (
              <motion.span
                layoutId="active-category-pill"
                className="absolute inset-0 -z-10 rounded-full bg-primary shadow-md shadow-primary/25"
                transition={
                  reduceMotion
                    ? { duration: 0.01 }
                    : { type: "spring", stiffness: 420, damping: 32 }
                }
              />
            )}

            <span className="relative">
              {category.emoji ? `${category.emoji} ` : ""}
              {category.name}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
