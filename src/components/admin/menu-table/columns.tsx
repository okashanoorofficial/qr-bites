"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ColumnDef, RowData } from "@tanstack/react-table";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  deleteMenuItem,
  toggleAvailability,
} from "@/actions/menu.actions";
import { Button } from "@/components/ui/button";
import { centsToCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface AdminMenuItem {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  imageUrl: string | null;
  isAvailable: boolean;
  categoryId: string;
  category: {
    name: string;
  };
}

declare module "@tanstack/react-table" {
  interface TableMeta<TData extends RowData> {
    onEdit: (item: TData) => void;
  }
}

function AvailabilityToggle({ item }: { item: AdminMenuItem }) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);

  const handleToggle = async (): Promise<void> => {
    setIsBusy(true);

    try {
      const result = await toggleAvailability({
        id: item.id,
        isAvailable: !item.isAvailable,
      });

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      toast.success(
        item.isAvailable
          ? `${item.name} is now sold out`
          : `${item.name} is back on the menu`,
      );
      router.refresh();
    } catch {
      toast.error("Could not update this item.");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={isBusy}
      aria-pressed={item.isAvailable}
      aria-label={
        item.isAvailable
          ? `Mark ${item.name} as sold out`
          : `Mark ${item.name} as available`
      }
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
        item.isAvailable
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
            item.isAvailable ? "bg-secondary-foreground" : "bg-muted-foreground",
          )}
        />
      )}
      {item.isAvailable ? "Available" : "Sold out"}
    </button>
  );
}

function DeleteItemButton({ item }: { item: AdminMenuItem }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    },
    [],
  );

  const handleClick = async (): Promise<void> => {
    // Two-step delete: first click arms the button, second click deletes.
    // No modal, no accidental taps on a busy manager's phone.
    if (!confirming) {
      setConfirming(true);
      resetTimer.current = setTimeout(() => setConfirming(false), 3000);
      return;
    }

    if (resetTimer.current) clearTimeout(resetTimer.current);
    setIsBusy(true);

    try {
      const result = await deleteMenuItem({ id: item.id });

      if (!result.ok) {
        toast.error(result.error);
        setConfirming(false);
        return;
      }

      toast.success(`${item.name} deleted`);
      router.refresh();
    } catch {
      toast.error("Could not delete this item.");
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
          ? `Confirm deleting ${item.name}`
          : `Delete ${item.name}`
      }
      className={cn(confirming && "rounded-xl")}
    >
      {isBusy ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      ) : (
        <Trash2 className="h-4 w-4" aria-hidden />
      )}
      {confirming ? "Tap again to delete" : null}
    </Button>
  );
}

export const columns: ColumnDef<AdminMenuItem>[] = [
  {
    accessorFn: (row) => row.category.name,
    id: "category",
    header: "Category",
    cell: ({ row }) => (
      <span className="inline-flex rounded-full bg-primary/15 px-3 py-1 text-xs font-bold text-foreground">
        {row.original.category.name}
      </span>
    ),
  },
  {
    accessorKey: "name",
    header: "Item",
    cell: ({ row }) => (
      <div className="min-w-0">
        <p className="truncate font-bold text-foreground">{row.original.name}</p>
        {row.original.description ? (
          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
            {row.original.description}
          </p>
        ) : null}
      </div>
    ),
  },
  {
    accessorKey: "priceCents",
    header: "Price",
    cell: ({ row }) => (
      <span className="font-bold tabular-nums text-foreground">
        {centsToCurrency(row.original.priceCents)}
      </span>
    ),
  },
  {
    accessorKey: "isAvailable",
    header: "Status",
    enableSorting: false,
    cell: ({ row }) => <AvailabilityToggle item={row.original} />,
  },
  {
    id: "actions",
    header: "Actions",
    enableSorting: false,
    cell: ({ row, table }) => {
      const item = row.original;
      const onEdit = table.options.meta?.onEdit;

      return (
        <div className="flex items-center justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onEdit?.(item)}
            aria-label={`Edit ${item.name}`}
            className="rounded-xl"
          >
            <Pencil className="h-4 w-4" aria-hidden />
            Edit
          </Button>
          <DeleteItemButton item={item} />
        </div>
      );
    },
  },
];
