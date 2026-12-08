import { z } from "zod";

export const createTableSchema = z
  .object({
    number: z
      .number()
      .int()
      .min(1, "Table number must be at least 1.")
      .max(999, "Table number is too large."),
    label: z
      .string()
      .trim()
      .max(60, "Label is too long.")
      .nullable()
      .optional(),
  })
  .strict();

export const updateTableSchema = createTableSchema
  .extend({
    id: z.string().cuid(),
  })
  .strict();

export const setTableActiveSchema = z
  .object({
    id: z.string().cuid(),
    isActive: z.boolean(),
  })
  .strict();

export const deleteTableSchema = z
  .object({
    id: z.string().cuid(),
  })
  .strict();
