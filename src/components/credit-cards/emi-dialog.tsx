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
import { creditCardEmiSchema, type CreditCardEmiInput } from "@/lib/validations/credit-card";
import { createCreditCardEmi, updateCreditCardEmi } from "@/actions/credit-cards";
import type { CreditCardEmiRow } from "@/components/credit-cards/credit-cards-view";

function EmiForm({
  creditCardId,
  emi,
  onSaved,
}: {
  creditCardId: string;
  emi: CreditCardEmiRow | null;
  onSaved: (emi: CreditCardEmiRow) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreditCardEmiInput>({
    resolver: zodResolver(creditCardEmiSchema),
    defaultValues: emi
      ? {
          name: emi.name,
          purchaseAmount: emi.purchaseAmount,
          monthlyAmount: emi.monthlyAmount,
          totalMonths: emi.totalMonths,
          monthsRemaining: emi.monthsRemaining,
        }
      : { name: "", purchaseAmount: null, monthlyAmount: 0, totalMonths: 1, monthsRemaining: 1 },
  });

  async function onSubmit(data: CreditCardEmiInput) {
    try {
      if (emi) {
        const saved = await updateCreditCardEmi(emi.id, data);
        toast.success("EMI updated");
        onSaved(saved);
      } else {
        const saved = await createCreditCardEmi(creditCardId, data);
        toast.success("EMI added");
        onSaved(saved);
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">What&apos;s it for</Label>
        <Input id="name" autoFocus placeholder="iPhone 15" {...register("name")} />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="purchaseAmount">Original purchase amount (optional)</Label>
        <Input
          id="purchaseAmount"
          type="number"
          step="0.01"
          {...register("purchaseAmount", {
            setValueAs: (v) => (v === "" ? null : Number(v)),
          })}
        />
        {errors.purchaseAmount && (
          <p className="text-sm text-destructive">{errors.purchaseAmount.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="monthlyAmount">Monthly installment</Label>
        <Input
          id="monthlyAmount"
          type="number"
          step="0.01"
          {...register("monthlyAmount", { valueAsNumber: true })}
        />
        {errors.monthlyAmount && (
          <p className="text-sm text-destructive">{errors.monthlyAmount.message}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="totalMonths">Total tenure (months)</Label>
          <Input
            id="totalMonths"
            type="number"
            step="1"
            min="1"
            {...register("totalMonths", { valueAsNumber: true })}
          />
          {errors.totalMonths && (
            <p className="text-sm text-destructive">{errors.totalMonths.message}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="monthsRemaining">Months remaining</Label>
          <Input
            id="monthsRemaining"
            type="number"
            step="1"
            min="0"
            {...register("monthsRemaining", { valueAsNumber: true })}
          />
          {errors.monthsRemaining && (
            <p className="text-sm text-destructive">{errors.monthsRemaining.message}</p>
          )}
        </div>
      </div>

      <DialogFooter>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          {emi ? "Save changes" : "Add EMI"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function EmiDialog({
  open,
  onOpenChange,
  creditCardId,
  emi,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  creditCardId: string;
  emi: CreditCardEmiRow | null;
  onSaved: (emi: CreditCardEmiRow) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{emi ? "Edit EMI" : "New EMI"}</DialogTitle>
        </DialogHeader>

        {open && (
          <EmiForm
            key={emi?.id ?? "new"}
            creditCardId={creditCardId}
            emi={emi}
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
