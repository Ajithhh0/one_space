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
import { bankAccountSchema, type BankAccountInput } from "@/lib/validations/bank-account";
import { createBankAccount, updateBankAccount } from "@/actions/bank-accounts";
import type { BankAccountRow } from "@/components/bank-accounts/bank-accounts-view";

function BankAccountForm({
  account,
  defaultCurrency,
  onSaved,
}: {
  account: BankAccountRow | null;
  defaultCurrency: string;
  onSaved: (account: BankAccountRow) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BankAccountInput>({
    resolver: zodResolver(bankAccountSchema),
    defaultValues: account
      ? { name: account.name, balance: account.balance, currency: account.currency }
      : { name: "", balance: 0, currency: defaultCurrency },
  });

  async function onSubmit(data: BankAccountInput) {
    try {
      if (account) {
        const saved = await updateBankAccount(account.id, data);
        toast.success("Account updated");
        onSaved(saved);
      } else {
        const saved = await createBankAccount(data);
        toast.success("Account added");
        onSaved(saved);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Account name</Label>
        <Input id="name" autoFocus placeholder="HDFC Savings" {...register("name")} />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-3">
        <div className="space-y-2">
          <Label htmlFor="balance">Current balance</Label>
          <Input
            id="balance"
            type="number"
            step="0.01"
            {...register("balance", { valueAsNumber: true })}
          />
          {errors.balance && <p className="text-sm text-destructive">{errors.balance.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="currency">Currency</Label>
          <Input id="currency" maxLength={3} className="w-20 uppercase" {...register("currency")} />
          {errors.currency && (
            <p className="text-sm text-destructive">{errors.currency.message}</p>
          )}
        </div>
      </div>

      <DialogFooter>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          {account ? "Save changes" : "Add account"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function BankAccountDialog({
  open,
  onOpenChange,
  account,
  defaultCurrency,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: BankAccountRow | null;
  defaultCurrency: string;
  onSaved: (account: BankAccountRow) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{account ? "Edit account" : "New bank account"}</DialogTitle>
        </DialogHeader>

        {open && (
          <BankAccountForm
            key={account?.id ?? "new"}
            account={account}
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
