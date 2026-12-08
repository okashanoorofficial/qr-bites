#!/usr/bin/env node
/**
 * Minimal end-to-end smoke test against a running server:
 *   pnpm build && pnpm start   (in one terminal)
 *   pnpm smoke                 (in another)
 * Override the target with SMOKE_BASE_URL=http://localhost:3000
 */
const baseUrl = (process.env.SMOKE_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");

async function check(label, path, validate) {
  const response = await fetch(`${baseUrl}${path}`);

  if (!response.ok) {
    throw new Error(`${label}: GET ${path} returned ${response.status}`);
  }

  if (validate) {
    await validate(response);
  }

  console.log(`PASS  ${label}  (${path} → ${response.status})`);
}

async function main() {
  await check("home page", "/");
  await check("kitchen board", "/kitchen");
  await check("admin overview", "/admin");
  await check("admin menu", "/admin/menu");
  await check("admin tables", "/admin/tables");
  await check("kitchen orders API", "/api/kitchen/orders", async (response) => {
    const body = await response.json();
    if (!Array.isArray(body.orders)) {
      throw new Error("kitchen orders API: expected { orders: [...] }");
    }
    console.log(`      ${body.orders.length} active ticket(s) on the board`);
  });

  console.log("\nSmoke test passed.");
}

main().catch((error) => {
  console.error(`\nSmoke test failed: ${error.message}`);
  console.error(`Is the app running at ${baseUrl}? Start it with: pnpm build && pnpm start`);
  process.exit(1);
});
