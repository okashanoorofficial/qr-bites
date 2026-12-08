"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { createMenuItem, updateMenuItem } from "@/actions/menu.actions";
import type { AdminMenuItem } from "@/components/admin/menu-table/columns";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface MenuItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: ReadonlyArray<{ id: string; name: string }>;
  /** null means "create a new item". */
  item: AdminMenuItem | null;
}

export function MenuItemDialog({
  open,
  onOpenChange,
  categories,
  item,
}: MenuItemDialogProps) {
  const router = useRouter();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Reset the form every time the dialog opens for a (possibly different) item.
  useEffect(() => {
    if (!open) return;

    setName(item?.name ?? "");
    setDescription(item?.description ?? "");
    setPrice(item ? (item.priceCents / 100).toFixed(2) : "");
    setImageUrl(item?.imageUrl ?? "");
    setCategoryId(item?.categoryId ?? categories[0]?.id ?? "");
    setFormError(null);
    setIsSaving(false);
  }, [open, item, categories]);

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();
    if (isSaving) return;

    const priceValue = Number(price);
    const priceCents = Math.round(priceValue * 100);

    if (!name.trim()) {
      setFormError("Give the item a name.");
      return;
    }

    if (!Number.isFinite(priceValue) || priceCents <= 0) {
      setFormError("Enter a price greater than zero, e.g. 8.99.");
      return;
    }

    if (!categoryId) {
      setFormError("Choose a category first (create one in the seed data or ask the developer).");
      return;
    }

    const payload = {
      name: name.trim(),
      description: description.trim() === "" ? null : description.trim(),
      priceCents,
      imageUrl: imageUrl.trim() === "" ? null : imageUrl.trim(),
      categoryId,
    };

    setIsSaving(true);
    setFormError(null);

    try {
      const result = item
        ? await updateMenuItem({ id: item.id, ...payload })
        : await createMenuItem(payload);

      if (!result.ok) {
        setFormError(result.error);
        return;
      }

      toast.success(item ? `${result.data.name} updated` : `${result.data.name} added to the menu`);
      onOpenChange(false);
      router.refresh();
    } catch {
      setFormError("Could not save this item. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto">
        <form onSubmit={handleSubmit} noValidate>
          <DialogHeader>
            <DialogTitle>
              {item ? "Edit menu item" : "Add menu item"}
            </DialogTitle>
            <DialogDescription>
              Prices are saved in cents behind the scenes, so $8.99 is stored
              as 899 — no rounding surprises at the till.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-5 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="menu-item-name">Name</Label>
              <Input
                id="menu-item-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Smash Burger"
                maxLength={100}
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="menu-item-description">
                Description{" "}
                <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Textarea
                id="menu-item-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Two smashed patties, cheddar, house sauce…"
                maxLength={500}
                rows={2}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="menu-item-price">Price ($)</Label>
                <Input
                  id="menu-item-price"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  placeholder="8.99"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="menu-item-category">Category</Label>
                <select
                  id="menu-item-category"
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  className="flex h-11 w-full rounded-2xl border border-input bg-card px-4 py-2 text-sm font-bold text-foreground shadow-sm focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  {categories.length === 0 ? (
                    <option value="">No categories yet</option>
                  ) : (
                    categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="menu-item-image">
                Image URL{" "}
                <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="menu-item-image"
                type="url"
                value={imageUrl}
                onChange={(event) => setImageUrl(event.target.value)}
                placeholder="https://images.unsplash.com/…"
              />
              <p className="text-xs text-muted-foreground">
                Leave empty to show a clean placeholder tile on the menu.
              </p>
            </div>

            {formError ? (
              <p
                role="alert"
                className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-bold text-destructive"
              >
                {formError}
              </p>
            ) : null}
          </div>

          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving} className="min-w-32">
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  Saving…
                </>
              ) : item ? (
                "Save changes"
              ) : (
                "Add item"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
