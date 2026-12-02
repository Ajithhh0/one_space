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
import { cashBalanceSchema, type CashBalanceInput } from "@/lib/validations/cash-balance";
import { updateCashBalance } from "@/actions/cash-balance";

function CashBalanceForm({
  balance,
  onSaved,
}: {
  balance: number;
  onSaved: (balance: number) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CashBalanceInput>({
    resolver: zodResolver(cashBalanceSchema),
    defaultValues: { balance },
  });

  async function onSubmit(data: CashBalanceInput) {
    try {
      const saved = await updateCashBalance(data.balance);
      toast.success("Cash balance updated");
      onSaved(saved);
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="balance">Cash on hand</Label>
        <Input
          id="balance"
          type="number"
          step="0.01"
          autoFocus
          {...register("balance", { valueAsNumber: true })}
        />
        {errors.balance && <p className="text-sm text-destructive">{errors.balance.message}</p>}
      </div>

      <DialogFooter>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          Save
        </Button>
      </DialogFooter>
    </form>
  );
}

export function CashBalanceDialog({
  open,
  onOpenChange,
  balance,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  balance: number;
  onSaved: (balance: number) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Update cash balance</DialogTitle>
        </DialogHeader>

        {open && (
          <CashBalanceForm
            key={balance}
            balance={balance}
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
