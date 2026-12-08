"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  Check,
  Copy,
  Loader2,
  Plus,
  Printer,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  createTable,
  deleteTable,
  setTableActive,
} from "@/actions/table.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export interface AdminTable {
  id: string;
  number: number;
  label: string | null;
  isActive: boolean;
  orderCount: number;
}

interface QrGeneratorProps {
  tables: AdminTable[];
}

function tableUrl(origin: string, tableId: string): string {
  return `${origin}/table/${tableId}`;
}

function CopyLinkButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Menu link copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy — long-press the link in the card below to copy it manually.");
    }
  };

  return (
    <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
      {copied ? (
        <Check className="h-4 w-4" aria-hidden />
      ) : (
        <Copy className="h-4 w-4" aria-hidden />
      )}
      {copied ? "Copied" : "Copy link"}
    </Button>
  );
}

function ActiveToggle({ table }: { table: AdminTable }) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);

  const handleToggle = async (): Promise<void> => {
    setIsBusy(true);

    try {
      const result = await setTableActive({
        id: table.id,
        isActive: !table.isActive,
      });

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      toast.success(
        table.isActive
          ? `Table ${table.number} deactivated — its QR no longer accepts orders`
          : `Table ${table.number} is accepting orders again`,
      );
      router.refresh();
    } catch {
      toast.error("Could not update this table.");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={isBusy}
      aria-pressed={table.isActive}
      aria-label={
        table.isActive
          ? `Deactivate table ${table.number}`
          : `Activate table ${table.number}`
      }
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
        table.isActive
          ? "bg-secondary/60 text-secondary-foreground hover:bg-secondary/80"
          : "bg-muted text-muted-foreground hover:bg-primary/15 hover:text-foreground",
      )}
    >
      {isBusy ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
      ) : (
        <span
          aria-hidden
          className={cn(
            "h-2 w-2 rounded-full",
            table.isActive ? "bg-secondary-foreground" : "bg-muted-foreground",
          )}
        />
      )}
      {table.isActive ? "Active" : "Inactive"}
    </button>
  );
}

function DeleteTableButton({ table }: { table: AdminTable }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  if (table.orderCount > 0) {
    return (
      <p className="text-xs text-muted-foreground">
        Has orders — deactivate instead of deleting.
      </p>
    );
  }

  const handleClick = async (): Promise<void> => {
    if (!confirming) {
      setConfirming(true);
      window.setTimeout(() => setConfirming(false), 3000);
      return;
    }

    setIsBusy(true);

    try {
      const result = await deleteTable({ id: table.id });

      if (!result.ok) {
        toast.error(result.error);
        setConfirming(false);
        return;
      }

      toast.success(`Table ${table.number} deleted`);
      router.refresh();
    } catch {
      toast.error("Could not delete this table.");
      setConfirming(false);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <Button
      type="button"
      variant={confirming ? "destructive" : "ghost"}
      size="sm"
      onClick={handleClick}
      disabled={isBusy}
      aria-label={
        confirming
          ? `Confirm deleting table ${table.number}`
          : `Delete table ${table.number}`
      }
    >
      {isBusy ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      ) : (
        <Trash2 className="h-4 w-4" aria-hidden />
      )}
      {confirming ? "Tap again to delete" : "Delete"}
    </Button>
  );
}

export function QrGenerator({ tables }: QrGeneratorProps) {
  const router = useRouter();

  // The QR payload must be an absolute URL to work after printing,
  // so it is built from the current origin once the browser is ready.
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const nextNumber =
    tables.reduce((max, table) => Math.max(max, table.number), 0) + 1;

  const [number, setNumber] = useState(String(nextNumber));
  const [label, setLabel] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setNumber((current) => {
      const parsed = Number(current);
      return Number.isInteger(parsed) && parsed >= nextNumber
        ? current
        : String(nextNumber);
    });
  }, [nextNumber]);

  const handleAddTable = async (
    event: React.FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();
    if (isAdding) return;

    const parsedNumber = Number(number);

    if (!Number.isInteger(parsedNumber) || parsedNumber < 1) {
      setFormError("Enter a table number starting at 1.");
      return;
    }

    setIsAdding(true);
    setFormError(null);

    try {
      const result = await createTable({
        number: parsedNumber,
        label: label.trim() === "" ? null : label.trim(),
      });

      if (!result.ok) {
        setFormError(result.error);
        return;
      }

      toast.success(`Table ${result.data.number} created — print its QR below`);
      setLabel("");
      router.refresh();
    } catch {
      setFormError("Could not create this table. Please try again.");
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div>
      <form
        onSubmit={handleAddTable}
        className="rounded-card bg-card p-5 shadow-lg shadow-primary/10"
      >
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-32 space-y-2">
            <Label htmlFor="new-table-number">Table no.</Label>
            <Input
              id="new-table-number"
              type="number"
              inputMode="numeric"
              min="1"
              value={number}
              onChange={(event) => setNumber(event.target.value)}
            />
          </div>

          <div className="min-w-48 flex-1 space-y-2">
            <Label htmlFor="new-table-label">
              Label{" "}
              <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="new-table-label"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder="Patio 2, Window Booth…"
              maxLength={60}
            />
          </div>

          <Button type="submit" disabled={isAdding} className="bg-accent text-accent-foreground shadow-cta hover:bg-accent/90">
            {isAdding ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Plus className="h-4 w-4" aria-hidden />
            )}
            Add table
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => window.print()}
            disabled={tables.filter((table) => table.isActive).length === 0}
          >
            <Printer className="h-4 w-4" aria-hidden />
            Print QR sheet
          </Button>
        </div>

        {formError ? (
          <p
            role="alert"
            className="mt-3 rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-bold text-destructive"
          >
            {formError}
          </p>
        ) : null}
      </form>

      {tables.length === 0 ? (
        <p className="mt-6 rounded-card bg-card px-5 py-10 text-center text-sm text-muted-foreground shadow-lg shadow-primary/10">
          No tables yet. Add table 1 above, print its QR, and stick it on the table.
        </p>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {tables.map((table) => {
            const url = origin === "" ? `/table/${table.id}` : tableUrl(origin, table.id);
            const displayName = table.label ?? `Table ${table.number}`;

            return (
              <article
                key={table.id}
                className={cn(
                  "rounded-card bg-card p-5 shadow-lg shadow-primary/10",
                  !table.isActive && "opacity-75",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-lg font-bold text-foreground">
                      {displayName}
                    </h3>
                    <p className="text-xs font-bold text-muted-foreground">
                      Table {table.number} · {table.orderCount}{" "}
                      {table.orderCount === 1 ? "order" : "orders"}
                    </p>
                  </div>
                  <ActiveToggle table={table} />
                </div>

                <div className="mt-4 flex justify-center rounded-2xl bg-muted/60 p-4">
                  <QRCodeSVG value={url} size={152} level="M" role="img" aria-label={`QR code for ${displayName}`} />
                </div>

                <p className="mt-3 break-all text-center text-xs text-muted-foreground">
                  {url}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <CopyLinkButton url={url} />
                  <DeleteTableButton table={table} />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
