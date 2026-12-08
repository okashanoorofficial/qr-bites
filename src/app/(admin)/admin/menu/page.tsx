import { DataTable } from "@/components/admin/menu-table/data-table";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminMenuPage() {
  const [items, categories] = await Promise.all([
    prisma.menuItem.findMany({
      orderBy: [{ category: { sortOrder: "asc" } }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        description: true,
        priceCents: true,
        imageUrl: true,
        isAvailable: true,
        categoryId: true,
        category: { select: { name: true } },
      },
    }),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
  ]);

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-6 lg:px-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Menu
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Dishes, prices, and availability. Sold-out items stay visible on the
          menu with a badge so diners aren&apos;t surprised at checkout.
        </p>
      </header>

      <div className="mt-6">
        <DataTable items={items} categories={categories} />
      </div>
    </div>
  );
}
