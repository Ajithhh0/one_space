"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { groceryListSchema, type GroceryListInput } from "@/lib/validations/grocery";
import { createGroceryList, renameGroceryList } from "@/actions/grocery";

export type GroceryListDialogList = { id: string; name: string };

function GroceryListForm({
  list,
  onSaved,
}: {
  list: GroceryListDialogList | null;
  onSaved: (list: GroceryListDialogList) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<GroceryListInput>({
    resolver: zodResolver(groceryListSchema),
    defaultValues: { name: list?.name ?? "" },
  });

  async function onSubmit(data: GroceryListInput) {
    try {
      if (list) {
        const saved = await renameGroceryList(list.id, data.name);
        toast.success("List renamed");
        onSaved(saved);
      } else {
        const saved = await createGroceryList(data.name);
        toast.success("List created");
        onSaved(saved);
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">List name</Label>
        <Input
          id="name"
          autoFocus
          placeholder="Weekly shop"
          defaultValue={list?.name ?? ""}
          {...register("name")}
        />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      </div>

      <DialogFooter>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          {list ? "Save" : "Create list"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function GroceryListDialog({
  open,
  onOpenChange,
  list,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  list: GroceryListDialogList | null;
  onSaved: (list: GroceryListDialogList) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{list ? "Rename list" : "New grocery list"}</DialogTitle>
        </DialogHeader>

        {open && (
          <GroceryListForm
            key={list?.id ?? "new"}
            list={list}
            onSaved={(saved) => {
              onSaved(saved);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
