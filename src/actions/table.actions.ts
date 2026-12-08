"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import {
  createTableSchema,
  deleteTableSchema,
  setTableActiveSchema,
  updateTableSchema,
} from "@/lib/validations/table.schema";
import type { ActionResult } from "@/types";

export interface TableResult {
  id: string;
  number: number;
  label: string | null;
  isActive: boolean;
}

function normalizeLabel(value: string | null | undefined): string | null {
  if (value === undefined || value === null || value.trim() === "") {
    return null;
  }

  return value.trim();
}

function revalidateTables(): void {
  revalidatePath("/admin/tables");
  revalidatePath("/", "layout");
}

export async function createTable(
  input: unknown,
): Promise<ActionResult<TableResult>> {
  const parsed = createTableSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Invalid table details." };
  }

  try {
    const existing = await prisma.table.findUnique({
      where: { number: parsed.data.number },
      select: { id: true },
    });

    if (existing) {
      return {
        ok: false,
        error: `Table ${parsed.data.number} already exists.`,
      };
    }

    const table = await prisma.table.create({
      data: {
        number: parsed.data.number,
        label: normalizeLabel(parsed.data.label),
      },
      select: { id: true, number: true, label: true, isActive: true },
    });

    revalidateTables();

    return { ok: true, data: table };
  } catch (error: unknown) {
    console.error("createTable failed:", error);
    return { ok: false, error: "Could not create this table. Please try again." };
  }
}

export async function updateTable(
  input: unknown,
): Promise<ActionResult<TableResult>> {
  const parsed = updateTableSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Invalid table details." };
  }

  try {
    const { id, number, label } = parsed.data;

    const clash = await prisma.table.findFirst({
      where: { number, NOT: { id } },
      select: { id: true },
    });

    if (clash) {
      return { ok: false, error: `Table ${number} already exists.` };
    }

    const table = await prisma.table.update({
      where: { id },
      data: { number, label: normalizeLabel(label) },
      select: { id: true, number: true, label: true, isActive: true },
    });

    revalidateTables();

    return { ok: true, data: table };
  } catch (error: unknown) {
    console.error("updateTable failed:", error);
    return { ok: false, error: "Could not update this table. Please try again." };
  }
}

export async function setTableActive(
  input: { id: string; isActive: boolean },
): Promise<ActionResult<TableResult>> {
  const parsed = setTableActiveSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Invalid table update." };
  }

  try {
    const table = await prisma.table.update({
      where: { id: parsed.data.id },
      data: { isActive: parsed.data.isActive },
      select: { id: true, number: true, label: true, isActive: true },
    });

    revalidateTables();

    return { ok: true, data: table };
  } catch (error: unknown) {
    console.error("setTableActive failed:", error);
    return { ok: false, error: "Could not update this table. Please try again." };
  }
}

export async function deleteTable(
  input: { id: string },
): Promise<ActionResult<{ id: string }>> {
  const parsed = deleteTableSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Invalid table ID." };
  }

  try {
    const orderCount = await prisma.order.count({
      where: { tableId: parsed.data.id },
    });

    if (orderCount > 0) {
      return {
        ok: false,
        error:
          "This table already has orders, so it cannot be deleted. Deactivate it instead — its QR will stop accepting orders.",
      };
    }

    const deleted = await prisma.table.delete({
      where: { id: parsed.data.id },
      select: { id: true },
    });

    revalidateTables();

    return { ok: true, data: deleted };
  } catch (error: unknown) {
    console.error("deleteTable failed:", error);
    return { ok: false, error: "Could not delete this table. Please try again." };
  }
}
