import { QRCodeSVG } from "qrcode.react";

import { cn } from "@/lib/utils";

export interface PrintableTable {
  id: string;
  number: number;
  label: string | null;
  isActive: boolean;
}

interface PrintableQrSheetProps {
  tables: PrintableTable[];
  /** Absolute origin (e.g. https://your-restaurant.com). Printed QR codes must contain a full URL. */
  origin: string;
}

/**
 * Clean, print-friendly grid: one card per active table.
 * Uses the browser's print dialog (Admin → Tables & QR → Print QR sheet);
 * the `qr-print-card` class in globals.css keeps each card on one page.
 */
export function PrintableQrSheet({ tables, origin }: PrintableQrSheetProps) {
  const activeTables = tables.filter((table) => table.isActive);

  if (activeTables.length === 0) {
    return (
      <section className="mt-10 rounded-card bg-card px-5 py-8 text-center shadow-lg shadow-primary/10 print:hidden">
        <h2 className="text-lg font-bold text-foreground">Printable QR sheet</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Activate at least one table and its scannable card will appear here.
        </p>
      </section>
    );
  }

  return (
    <section className="mt-10">
      <div className="print:hidden">
        <h2 className="text-xl font-bold text-foreground">Printable QR sheet</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Exactly what prints on paper — one card per active table. Trim along
          the card edge and place it on the table.
        </p>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 print:grid-cols-2 print:gap-3">
        {activeTables.map((table) => {
          const url = `${origin}/table/${table.id}`;
          const displayName = table.label ?? `Table ${table.number}`;

          return (
            <article
              key={table.id}
              className={cn(
                "qr-print-card rounded-card border-2 border-dashed border-primary/40 bg-card p-6 text-center shadow-lg shadow-primary/10 print:shadow-none",
              )}
            >
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-primary">
                QR Bites
              </p>
              <h3 className="mt-1 text-2xl font-bold text-foreground">
                {displayName}
              </h3>
              <p className="text-sm text-muted-foreground">
                Scan to see the menu &amp; order
              </p>

              <div className="mt-4 flex justify-center">
                <QRCodeSVG value={url} size={180} level="M" role="img" aria-label={`QR code for ${displayName}`} />
              </div>

              <p className="mt-3 text-xs font-bold text-muted-foreground">
                Table {table.number}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
