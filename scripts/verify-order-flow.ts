import "dotenv/config";

import {
  advanceOrderStatus,
  placeOrder,
} from "../src/actions/order.actions";
import { prisma } from "../src/lib/prisma";

/**
 * End-to-end verification of the real order path — the same server actions
 * the customer menu calls, with no shortcuts:
 *
 *   1. Places an order (server re-reads prices, assigns the ticket number)
 *   2. Proves an invalid jump (RECEIVED → READY) is rejected
 *   3. Advances the ticket RECEIVED → PREPARING → READY
 *   4. Places a second, fresh ticket and leaves it NEW on the board
 *
 * Run after `pnpm setup`:  pnpm verify:order
 * This writes demo orders to the local database; re-seed to reset.
 */
async function mustFindItem(name: string) {
  const item = await prisma.menuItem.findFirst({
    where: { name },
    select: { id: true, priceCents: true },
  });

  if (!item) {
    throw new Error(
      `Menu item "${name}" not found — run \`pnpm db:seed\` first.`,
    );
  }

  return item;
}

async function main(): Promise<void> {
  const table = await prisma.table.findFirst({
    where: { isActive: true },
    orderBy: { number: "asc" },
    select: { id: true, number: true },
  });

  if (!table) {
    throw new Error("No active table found — run `pnpm db:seed` first.");
  }

  const burger = await mustFindItem("Smash Burger");
  const fries = await mustFindItem("Crispy Fries");
  const lemonade = await mustFindItem("Fresh Lemonade");

  // 1 — Place the first order: 2× Smash Burger + 1× Crispy Fries.
  const first = await placeOrder({
    tableId: table.id,
    note: "Verify-order-flow test ticket",
    items: [
      { menuItemId: burger.id, quantity: 2 },
      { menuItemId: fries.id, quantity: 1 },
    ],
  });

  if (!first.ok) {
    throw new Error(`placeOrder failed: ${first.error}`);
  }

  const expectedTotal = burger.priceCents * 2 + fries.priceCents;
  console.log(
    `Placed ticket #${first.data.ticketNumber} — total $${(first.data.totalCents / 100).toFixed(2)} (expected $${(expectedTotal / 100).toFixed(2)})`,
  );

  if (first.data.totalCents !== expectedTotal) {
    throw new Error("Server total does not match the menu prices.");
  }

  // 2 — Invalid transition must be refused.
  const invalid = await advanceOrderStatus(first.data.id, "READY");
  if (invalid.ok) {
    throw new Error("RECEIVED → READY should have been rejected.");
  }
  console.log(`Rejected RECEIVED → READY: "${invalid.error}"`);

  // 3 — Valid transitions.
  for (const next of ["PREPARING", "READY"] as const) {
    const moved = await advanceOrderStatus(first.data.id, next);
    if (!moved.ok) {
      throw new Error(`Advance to ${next} failed: ${moved.error}`);
    }
    console.log(`Ticket #${first.data.ticketNumber} → ${next}`);
  }

  // 4 — Second ticket, left NEW so the kitchen board has something to cook.
  const second = await placeOrder({
    tableId: table.id,
    items: [{ menuItemId: lemonade.id, quantity: 1 }],
  });

  if (!second.ok) {
    throw new Error(`Second placeOrder failed: ${second.error}`);
  }

  console.log(
    `Placed ticket #${second.data.ticketNumber} (left in New) — open /kitchen and press "Start Preparing".`,
  );
  console.log("\nOrder flow verified end to end.");
}

main()
  .catch((error: unknown) => {
    console.error("Verify failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
