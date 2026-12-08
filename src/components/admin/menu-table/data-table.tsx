"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from "@tanstack/react-table";
import { Plus, Search } from "lucide-react";

import {
  columns,
  type AdminMenuItem,
} from "@/components/admin/menu-table/columns";
import { MenuItemDialog } from "@/components/admin/menu-table/MenuItemDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface DataTableProps {
  items: AdminMenuItem[];
  categories: ReadonlyArray<{ id: string; name: string }>;
}

export function DataTable({ items, categories }: DataTableProps) {
  const router = useRouter();

  const [nameFilter, setNameFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([
    { id: "category", desc: false },
    { id: "name", desc: false },
  ]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AdminMenuItem | null>(null);

  const table = useReactTable({
    data: items,
    columns,
    state: {
      sorting,
      globalFilter: nameFilter,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setNameFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    globalFilterFn: (row, _columnId, filterValue) => {
      const query = String(filterValue).trim().toLowerCase();
      if (query === "") return true;

      const haystack =
        `${row.original.name} ${row.original.category.name} ${row.original.description ?? ""}`.toLowerCase();

      return haystack.includes(query);
    },
    meta: {
      onEdit: (item: AdminMenuItem) => {
        setEditingItem(item);
        setDialogOpen(true);
      },
    },
  });

  const rows = useMemo(() => table.getRowModel().rows, [table]);

  const openCreateDialog = (): void => {
    setEditingItem(null);
    setDialogOpen(true);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={nameFilter}
            onChange={(event) => setNameFilter(event.target.value)}
            placeholder="Search dishes or categories…"
            aria-label="Search menu items"
            className="pl-11"
          />
        </div>

        <p className="text-xs font-bold text-muted-foreground">
          {items.length} {items.length === 1 ? "item" : "items"}
        </p>

        <Button
          type="button"
          onClick={openCreateDialog}
          className="ml-auto bg-accent text-accent-foreground shadow-cta hover:bg-accent/90"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Add item
        </Button>
      </div>

      <div className="mt-4 overflow-x-auto rounded-card border border-border/70 bg-card shadow-lg shadow-primary/5">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-border/70 bg-muted/50">
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    scope="col"
                    className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted-foreground"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>

          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-12 text-center text-sm text-muted-foreground"
                >
                  {items.length === 0
                    ? "The menu is empty. Add the first dish with the button above."
                    : "No items match your search."}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.id}
                  className={cn(
                    "border-b border-border/50 transition-colors last:border-0 hover:bg-muted/40",
                    !row.original.isAvailable && "opacity-70",
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3 align-middle">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <MenuItemDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) {
            setEditingItem(null);
            router.refresh();
          }
        }}
        categories={categories}
        item={editingItem}
      />
    </div>
  );
}
