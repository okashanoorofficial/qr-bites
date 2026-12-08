"use server";

import { prisma } from "@/lib/prisma";
import { broadcastOrderUpdate } from "@/lib/realtime";
import {
  advanceOrderStatusSchema,
  placeOrderSchema,
} from "@/lib/validations/order.schema";
import type {
  ActionResult,
  OrderStatus,
  PlaceOrderInput,
  PlacedOrder,
} from "@/types";

/** Errors whose message is safe to show the diner or the kitchen. Anything else is logged, not leaked. */
class UserFacingError extends Error {}

const transitions: Record<OrderStatus, readonly OrderStatus[]> = {
  RECEIVED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["SERVED"],
  SERVED: [],
  CANCELLED: [],
};

export async function placeOrder(
  input: PlaceOrderInput,
): Promise<ActionResult<PlacedOrder>> {
  const parsed = placeOrderSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: "Invalid order details. Please review your cart.",
    };
  }

  const { tableId, note, items } = parsed.data;

  try {
    const order = await prisma.$transaction(async (tx) => {
      const table = await tx.table.findUnique({
        where: { id: tableId },
        select: { id: true, isActive: true },
      });

      if (!table || !table.isActive) {
        throw new UserFacingError("This table is currently unavailable.");
      }

      const menuItemIds = items.map((item) => item.menuItemId);

      const menuItems = await tx.menuItem.findMany({
        where: { id: { in: menuItemIds }, isAvailable: true },
        select: { id: true, name: true, priceCents: true },
      });

      if (menuItems.length !== items.length) {
        throw new UserFacingError(
          "One or more items are unavailable. Please refresh the menu.",
        );
      }

      const menuItemMap = new Map(menuItems.map((item) => [item.id, item]));

      const orderItems = items.map((item) => {
        const menuItem = menuItemMap.get(item.menuItemId);

        if (!menuItem) {
          throw new UserFacingError("A menu item is no longer available.");
        }

        return {
          menuItemId: menuItem.id,
          nameSnapshot: menuItem.name,
          unitPriceCents: menuItem.priceCents,
          quantity: item.quantity,
        };
      });

      const totalCents = orderItems.reduce(
        (total, item) => total + item.unitPriceCents * item.quantity,
        0,
      );

      if (!Number.isSafeInteger(totalCents) || totalCents <= 0) {
        throw new UserFacingError("Invalid order total.");
      }

      // Kitchen ticket numbers are short and human-friendly ("Ticket #42").
      // Assigning max + 1 inside the transaction keeps the sequence correct
      // on both SQLite and Postgres without relying on DB autoincrement.
      const highest = await tx.order.aggregate({
        _max: { ticketNumber: true },
      });
      const ticketNumber = (highest._max.ticketNumber ?? 0) + 1;

      return tx.order.create({
        data: {
          tableId,
          ticketNumber,
          note: note || null,
          totalCents,
          status: "RECEIVED",
          items: { create: orderItems },
        },
        select: { id: true, ticketNumber: true, totalCents: true },
      });
    });

    // Notify the kitchen only after the transaction has committed, so the
    // board never flashes a ticket that failed to save.
    broadcastOrderUpdate("ORDER_CREATED", order.id);

    return {
      ok: true,
      data: {
        id: order.id,
        ticketNumber: order.ticketNumber,
        totalCents: order.totalCents,
      },
    };
  } catch (error: unknown) {
    if (error instanceof UserFacingError) {
      return { ok: false, error: error.message };
    }

    console.error("placeOrder failed:", error);

    return {
      ok: false,
      error:
        "Unable to place your order. Please try again in a moment.",
    };
  }
}

export async function advanceOrderStatus(
  orderId: string,
  newStatus: OrderStatus,
): Promise<ActionResult<{ id: string; status: OrderStatus }>> {
  const parsed = advanceOrderStatusSchema.safeParse({ orderId, newStatus });

  if (!parsed.success) {
    return { ok: false, error: "Invalid order or status." };
  }

  const { orderId: validOrderId, newStatus: targetStatus } = parsed.data;

  try {
    const order = await prisma.order.findUnique({
      where: { id: validOrderId },
      select: { id: true, status: true },
    });

    if (!order) {
      return { ok: false, error: "Order not found." };
    }

    const currentStatus = order.status as OrderStatus;

    if (!transitions[currentStatus]?.includes(targetStatus)) {
      return {
        ok: false,
        error: `Invalid status transition: ${currentStatus} → ${targetStatus}.`,
      };
    }

    const updatedOrder = await prisma.order.update({
      where: { id: validOrderId },
      data: {
        status: targetStatus,
        statusChangedAt: new Date(),
      },
      select: { id: true, status: true },
    });

    broadcastOrderUpdate(
      targetStatus === "CANCELLED" ? "ORDER_CANCELLED" : "ORDER_UPDATED",
      updatedOrder.id,
    );

    return {
      ok: true,
      data: {
        id: updatedOrder.id,
        status: updatedOrder.status as OrderStatus,
      },
    };
  } catch (error: unknown) {
    console.error("advanceOrderStatus failed:", error);

    return {
      ok: false,
      error: "Unable to update order status. Please try again.",
    };
  }
}
