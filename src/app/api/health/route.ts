import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

// Never cache — this is what the host's health check pings.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [tables, menuItems, openOrders] = await Promise.all([
      prisma.table.count(),
      prisma.menuItem.count(),
      prisma.order.count({
        where: { status: { in: ["RECEIVED", "PREPARING", "READY"] } },
      }),
    ]);

    return NextResponse.json({
      ok: true,
      tables,
      menuItems,
      openOrders,
      uptimeSeconds: Math.round(process.uptime()),
      checkedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Database is not reachable." },
      { status: 503 },
    );
  }
}
