import { headers } from "next/headers";

import {
  QrGenerator,
  type AdminTable,
} from "@/components/admin/qr/QrGenerator";
import { PrintableQrSheet } from "@/components/admin/qr/PrintableQrSheet";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function getOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();

  if (configured) {
    return configured.replace(/\/$/, "");
  }

  const requestHeaders = await headers();
  const host =
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");

  if (host) {
    const protocol =
      requestHeaders.get("x-forwarded-proto") ??
      (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");

    return `${protocol}://${host}`;
  }

  return "http://localhost:3000";
}

export default async function AdminTablesPage() {
  const origin = await getOrigin();

  const tables = await prisma.table.findMany({
    orderBy: { number: "asc" },
    select: {
      id: true,
      number: true,
      label: true,
      isActive: true,
      _count: { select: { orders: true } },
    },
  });

  const adminTables: AdminTable[] = tables.map((table) => ({
    id: table.id,
    number: table.number,
    label: table.label,
    isActive: table.isActive,
    orderCount: table._count.orders,
  }));

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-6 lg:px-8">
      <header className="print:hidden">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Tables &amp; QR codes
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Each table has its own unguessable QR link. Print the sheet, trim the
          cards, and place one on every table — scanning it opens the menu
          already tied to that table. Deactivating a table stops its QR from
          accepting new orders without breaking past tickets.
        </p>
      </header>

      <div className="mt-6 print:hidden">
        <QrGenerator tables={adminTables} />
      </div>

      <PrintableQrSheet tables={adminTables} origin={origin} />
    </div>
  );
}
