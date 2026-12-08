import { notFound } from "next/navigation";
import { UtensilsCrossed } from "lucide-react";

import { MenuExperience } from "@/components/customer/MenuExperience";
import { prisma } from "@/lib/prisma";
import type { CategoryDTO, MenuItemDTO } from "@/types";

// The menu is editable in Admin, so this page is always rendered fresh.
export const dynamic = "force-dynamic";

export default async function CustomerTablePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const table = await prisma.table.findUnique({
    where: { id },
    select: { id: true, number: true, label: true, isActive: true },
  });

  if (!table) {
    notFound();
  }

  if (!table.isActive) {
    return (
      <main className="mx-auto flex min-h-[70dvh] w-full max-w-md flex-col items-center justify-center px-5 py-16 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-primary/15 text-primary">
          <UtensilsCrossed className="h-7 w-7" aria-hidden />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-foreground">
          This table isn&apos;t ordering right now
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Table {table.number}
          {table.label ? ` (${table.label})` : ""} is currently inactive.
          Please ask a member of staff — they&apos;ll be happy to help, or
          scan the QR code on an active table.
        </p>
      </main>
    );
  }

  const [categories, items] = await Promise.all([
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, emoji: true },
    }),
    prisma.menuItem.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        description: true,
        priceCents: true,
        imageUrl: true,
        isAvailable: true,
        categoryId: true,
      },
    }),
  ]);

  const categoryDTOs: CategoryDTO[] = categories;
  const itemDTOs: MenuItemDTO[] = items;

  return (
    <MenuExperience
      tableId={table.id}
      tableNumber={table.number}
      tableLabel={table.label}
      categories={categoryDTOs}
      items={itemDTOs}
    />
  );
}
