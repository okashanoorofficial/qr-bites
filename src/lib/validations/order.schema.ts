import { z } from "zod";

export const MAX_QUANTITY_PER_LINE = 20;
export const MAX_ORDER_LINES = 50;
export const NOTE_MAX_LENGTH = 200;

export const orderStatusSchema = z.enum([
  "RECEIVED",
  "PREPARING",
  "READY",
  "SERVED",
  "CANCELLED",
]);

/**
 * The client sends ids and quantities only — never prices. `placeOrder`
 * re-reads every price from the database inside the transaction, so a
 * tampered cart cannot invent its own total.
 */
export const placeOrderSchema = z
  .object({
    tableId: z.string().cuid(),
    note: z.string().trim().max(NOTE_MAX_LENGTH).optional(),
    items: z
      .array(
        z.object({
          menuItemId: z.string().cuid(),
          quantity: z
            .number()
            .int()
            .min(1)
            .max(MAX_QUANTITY_PER_LINE),
        }),
      )
      .min(1)
      .max(MAX_ORDER_LINES),
  })
  .strict()
  .refine(
    (input) =>
      new Set(input.items.map((item) => item.menuItemId)).size ===
      input.items.length,
    {
      message: "Duplicate menu items are not allowed.",
      path: ["items"],
    },
  );

export const advanceOrderStatusSchema = z
  .object({
    orderId: z.string().cuid(),
    newStatus: orderStatusSchema,
  })
  .strict();
