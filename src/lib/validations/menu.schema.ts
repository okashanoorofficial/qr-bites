import { z } from "zod";

export const MAX_PRICE_CENTS = 100_000_000;
export const MAX_NAME_LENGTH = 100;
export const MAX_DESCRIPTION_LENGTH = 500;
export const MAX_IMAGE_URL_LENGTH = 2048;

export const createMenuItemSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Item name is required.")
      .max(MAX_NAME_LENGTH),
    description: z
      .string()
      .trim()
      .max(MAX_DESCRIPTION_LENGTH)
      .nullable()
      .optional(),
    priceCents: z
      .number()
      .int()
      .min(1, "Price must be greater than zero.")
      .max(MAX_PRICE_CENTS),
    imageUrl: z
      .string()
      .trim()
      .url()
      .max(MAX_IMAGE_URL_LENGTH)
      .nullable()
      .optional(),
    categoryId: z.string().cuid(),
  })
  .strict();

export const updateMenuItemSchema = createMenuItemSchema
  .extend({
    id: z.string().cuid(),
  })
  .strict();

export const deleteMenuItemSchema = z
  .object({
    id: z.string().cuid(),
  })
  .strict();

export const toggleAvailabilitySchema = z
  .object({
    id: z.string().cuid(),
    isAvailable: z.boolean(),
  })
  .strict();

export type CreateMenuItemInput = z.infer<typeof createMenuItemSchema>;
export type UpdateMenuItemInput = z.infer<typeof updateMenuItemSchema>;
