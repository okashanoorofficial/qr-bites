import { prisma } from "@/lib/prisma";
import type { KitchenOrder } from "@/hooks/useKitchenOrders";
import type { OrderStatus } from "@/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Statuses that belong on the kitchen board. SERVED tickets leave; CANCELLED stays in the admin audit trail only. */
const BOARD_STATUSES: OrderStatus[] = ["RECEIVED", "PREPARING", "READY"];

/**
 * Snapshot of the kitchen board. The client polls this every 5 seconds
 * (SWR) and revalidates instantly when the SSE stream announces a change,
 * so the board converges even if a push event is missed.
 */
export async function GET(): Promise<Response> {
  try {
    const orders = await prisma.order.findMany({
      where: { status: { in: BOARD_STATUSES } },
      orderBy: { createdAt: "asc" },
      include: {
        table: { select: { number: true, label: true } },
        items: {
          select: {
            id: true,
            nameSnapshot: true,
            unitPriceCents: true,
            quantity: true,
            note: true,
          },
        },
      },
    });

    const payload: { orders: KitchenOrder[] } = {
      orders: orders.map((order) => ({
        id: order.id,
        ticketNumber: order.ticketNumber,
        tableId: order.tableId,
        status: order.status as OrderStatus,
        note: order.note,
        totalCents: order.totalCents,
        createdAt: order.createdAt.toISOString(),
        updatedAt: order.updatedAt.toISOString(),
        statusChangedAt: order.statusChangedAt.toISOString(),
        table: order.table,
        items: order.items,
      })),
    };

    return Response.json(payload, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error: unknown) {
    console.error("GET /api/kitchen/orders failed:", error);

    return Response.json(
      { error: "Failed to fetch kitchen orders." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
