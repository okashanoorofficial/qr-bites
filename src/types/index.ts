/**
 * Shared contracts between the customer menu, the kitchen display, and the
 * admin panel. Money is always integer cents; `lib/format.ts` is the only
 * place that turns cents into a display string.
 */

export interface MenuItemDTO {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  imageUrl: string | null;
  isAvailable: boolean;
  categoryId: string;
}

export interface CategoryDTO {
  id: string;
  name: string;
  emoji: string | null;
}

export interface CartLine {
  menuItemId: string;
  name: string;
  priceCents: number;
  imageUrl: string | null;
  quantity: number;
}

export interface PlaceOrderInput {
  tableId: string;
  note?: string;
  /** Ids and quantities only. The server re-reads prices from the DB and writes the snapshots. */
  items: ReadonlyArray<{ menuItemId: string; quantity: number }>;
}

export interface PlacedOrder {
  id: string;
  ticketNumber: number;
  totalCents: number;
}

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

/**
 * Order lifecycle. Stored as a validated string in SQLite (see
 * prisma/schema.prisma); these are the only values the actions accept.
 * Kanban columns map to the first three; SERVED leaves the board and
 * CANCELLED is kept for audit.
 */
export type OrderStatus =
  | "RECEIVED"
  | "PREPARING"
  | "READY"
  | "SERVED"
  | "CANCELLED";

export const ORDER_STATUSES: readonly OrderStatus[] = [
  "RECEIVED",
  "PREPARING",
  "READY",
  "SERVED",
  "CANCELLED",
] as const;
