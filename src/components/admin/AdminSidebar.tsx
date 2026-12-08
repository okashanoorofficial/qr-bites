"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChefHat,
  LayoutDashboard,
  QrCode,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/menu", label: "Menu", icon: UtensilsCrossed },
  { href: "/admin/tables", label: "Tables & QR", icon: QrCode },
  { href: "/kitchen", label: "Kitchen Display", icon: ChefHat },
];

function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/** Admin shell navigation — a sidebar on desktop, a horizontal pill bar on phones the manager carries around. */
export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border/70 bg-card/70 backdrop-blur-xl lg:flex">
        <div className="px-6 pb-6 pt-7">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-primary">
            QR Bites
          </p>
          <p className="mt-1 text-xl font-bold text-foreground">Admin</p>
        </div>

        <nav aria-label="Admin" className="flex flex-col gap-1.5 px-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                    : "text-muted-foreground hover:bg-primary/10 hover:text-foreground",
                )}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <p className="mt-auto px-6 pb-6 text-xs leading-relaxed text-muted-foreground">
          Changes here are live on every diner&apos;s menu the moment you save.
        </p>
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl lg:hidden">
        <div className="flex items-center justify-between px-5 pt-4">
          <p className="text-base font-bold text-foreground">
            QR Bites <span className="text-primary">Admin</span>
          </p>
        </div>
        <nav
          aria-label="Admin"
          className="scrollbar-none flex gap-2 overflow-x-auto px-5 py-3"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                    : "bg-card/80 text-muted-foreground hover:bg-primary/10 hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}
