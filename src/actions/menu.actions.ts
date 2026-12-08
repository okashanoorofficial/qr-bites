"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import {
  createMenuItemSchema,
  deleteMenuItemSchema,
  toggleAvailabilitySchema,
  updateMenuItemSchema,
} from "@/lib/validations/menu.schema";
import type { ActionResult } from "@/types";

interface MenuItemResult {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  imageUrl: string | null;
  isAvailable: boolean;
  categoryId: string;
}

function normalizeOptionalString(
  value: string | null | undefined,
): string | null {
  if (value === undefined || value === null || value.trim() === "") {
    return null;
  }

  return value.trim();
}

function handleMutationError(
  operation: string,
  error: unknown,
): ActionResult<never> {
  console.error(`${operation} failed:`, error);

  return {
    ok: false,
    error: "Something went wrong. Please try again.",
  };
}

export async function createMenuItem(
  input: unknown,
): Promise<ActionResult<MenuItemResult>> {
  const parsed = createMenuItemSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Invalid menu item details." };
  }

  try {
    const data = parsed.data;

    const category = await prisma.category.findUnique({
      where: { id: data.categoryId },
      select: { id: true },
    });

    if (!category) {
      return { ok: false, error: "Selected category does not exist." };
    }

    const menuItem = await prisma.menuItem.create({
      data: {
        name: data.name,
        description: normalizeOptionalString(data.description),
        priceCents: data.priceCents,
        imageUrl: normalizeOptionalString(data.imageUrl),
        categoryId: data.categoryId,
      },
      select: {
        id: true,
        name: true,
        description: true,
        priceCents: true,
        imageUrl: true,
        isAvailable: true,
        categoryId: true,
      },
    });

    revalidatePath("/admin/menu");

    return { ok: true, data: menuItem };
  } catch (error: unknown) {
    return handleMutationError("createMenuItem", error);
  }
}

export async function updateMenuItem(
  input: unknown,
): Promise<ActionResult<MenuItemResult>> {
  const parsed = updateMenuItemSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Invalid menu item details." };
  }

  try {
    const { id, ...data } = parsed.data;

    const category = await prisma.category.findUnique({
      where: { id: data.categoryId },
      select: { id: true },
    });

    if (!category) {
      return { ok: false, error: "Selected category does not exist." };
    }

    const menuItem = await prisma.menuItem.update({
      where: { id },
      data: {
        name: data.name,
        description: normalizeOptionalString(data.description),
        priceCents: data.priceCents,
        imageUrl: normalizeOptionalString(data.imageUrl),
        categoryId: data.categoryId,
      },
      select: {
        id: true,
        name: true,
        description: true,
        priceCents: true,
        imageUrl: true,
        isAvailable: true,
        categoryId: true,
      },
    });

    revalidatePath("/admin/menu");

    return { ok: true, data: menuItem };
  } catch (error: unknown) {
    return handleMutationError("updateMenuItem", error);
  }
}

export async function deleteMenuItem(
  input: { id: string },
): Promise<ActionResult<{ id: string }>> {
  const parsed = deleteMenuItemSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Invalid menu item ID." };
  }

  try {
    // Existing order lines keep their frozen name/price snapshot
    // (menuItemId becomes null), so deleting a dish never rewrites history.
    const deleted = await prisma.menuItem.delete({
      where: { id: parsed.data.id },
      select: { id: true },
    });

    revalidatePath("/admin/menu");

    return { ok: true, data: deleted };
  } catch (error: unknown) {
    return handleMutationError("deleteMenuItem", error);
  }
}

export async function toggleAvailability(
  input: { id: string; isAvailable: boolean },
): Promise<ActionResult<MenuItemResult>> {
  const parsed = toggleAvailabilitySchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Invalid availability update." };
  }

  try {
    const menuItem = await prisma.menuItem.update({
      where: { id: parsed.data.id },
      data: { isAvailable: parsed.data.isAvailable },
      select: {
        id: true,
        name: true,
        description: true,
        priceCents: true,
        imageUrl: true,
        isAvailable: true,
        categoryId: true,
      },
    });

    revalidatePath("/admin/menu");

    return { ok: true, data: menuItem };
  } catch (error: unknown) {
    return handleMutationError("toggleAvailability", error);
  }
}
