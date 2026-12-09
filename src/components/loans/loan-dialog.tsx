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
import { loanSchema, type LoanInput } from "@/lib/validations/loan";
import { createLoan, updateLoan } from "@/actions/loans";
import type { LoanRow } from "@/components/loans/loans-view";

function LoanForm({
  loan,
  defaultCurrency,
  onSaved,
}: {
  loan: LoanRow | null;
  defaultCurrency: string;
  onSaved: (loan: LoanRow) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoanInput>({
    resolver: zodResolver(loanSchema),
    defaultValues: loan
      ? {
          name: loan.name,
          principal: loan.principal,
          emiAmount: loan.emiAmount,
          totalMonths: loan.totalMonths,
          monthsRemaining: loan.monthsRemaining,
          totalPaid: loan.totalPaid,
          currency: loan.currency,
        }
      : {
          name: "",
          principal: 0,
          emiAmount: 0,
          totalMonths: 1,
          monthsRemaining: 1,
          totalPaid: 0,
          currency: defaultCurrency,
        },
  });

  async function onSubmit(data: LoanInput) {
    try {
      if (loan) {
        const saved = await updateLoan(loan.id, data);
        toast.success("Loan updated");
        onSaved(saved);
      } else {
        const saved = await createLoan(data);
        toast.success("Loan added");
        onSaved(saved);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Loan name</Label>
        <Input id="name" autoFocus placeholder="Car loan" {...register("name")} />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-3">
        <div className="space-y-2">
          <Label htmlFor="principal">Principal</Label>
          <Input
            id="principal"
            type="number"
            step="0.01"
            {...register("principal", { valueAsNumber: true })}
          />
          {errors.principal && (
            <p className="text-sm text-destructive">{errors.principal.message}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="currency">Currency</Label>
          <Input id="currency" maxLength={3} className="w-20 uppercase" {...register("currency")} />
          {errors.currency && (
            <p className="text-sm text-destructive">{errors.currency.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="emiAmount">Monthly EMI</Label>
        <Input
          id="emiAmount"
          type="number"
          step="0.01"
          {...register("emiAmount", { valueAsNumber: true })}
        />
        {errors.emiAmount && <p className="text-sm text-destructive">{errors.emiAmount.message}</p>}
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

      <div className="space-y-2">
        <Label htmlFor="totalPaid">Already paid</Label>
        <Input
          id="totalPaid"
          type="number"
          step="0.01"
          min="0"
          {...register("totalPaid", { valueAsNumber: true })}
        />
        <p className="text-sm text-muted-foreground">
          How much you&apos;ve paid toward this loan so far — before you started tracking it here,
          if at all. Leave at 0 for a brand-new loan.
        </p>
        {errors.totalPaid && <p className="text-sm text-destructive">{errors.totalPaid.message}</p>}
      </div>

      <DialogFooter>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          {loan ? "Save changes" : "Add loan"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function LoanDialog({
  open,
  onOpenChange,
  loan,
  defaultCurrency,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loan: LoanRow | null;
  defaultCurrency: string;
  onSaved: (loan: LoanRow) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{loan ? "Edit loan" : "New loan"}</DialogTitle>
        </DialogHeader>

        {open && (
          <LoanForm
            key={loan?.id ?? "new"}
            loan={loan}
            defaultCurrency={defaultCurrency}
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
