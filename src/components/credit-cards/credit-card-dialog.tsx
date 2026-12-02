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
import { creditCardSchema, type CreditCardInput } from "@/lib/validations/credit-card";
import { createCreditCard, updateCreditCard } from "@/actions/credit-cards";
import type { CreditCardRow } from "@/components/credit-cards/credit-cards-view";

function CreditCardForm({
  card,
  defaultCurrency,
  onSaved,
}: {
  card: CreditCardRow | null;
  defaultCurrency: string;
  onSaved: (card: CreditCardRow) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreditCardInput>({
    resolver: zodResolver(creditCardSchema),
    defaultValues: card
      ? {
          name: card.name,
          creditLimit: card.creditLimit,
          balance: card.balance,
          currency: card.currency,
        }
      : { name: "", creditLimit: null, balance: 0, currency: defaultCurrency },
  });

  async function onSubmit(data: CreditCardInput) {
    try {
      if (card) {
        const saved = await updateCreditCard(card.id, data);
        toast.success("Card updated");
        onSaved({ ...saved, emis: card.emis });
      } else {
        const saved = await createCreditCard(data);
        toast.success("Card added");
        onSaved(saved);
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Card name</Label>
        <Input id="name" autoFocus placeholder="HDFC Regalia" {...register("name")} />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="creditLimit">Credit limit (optional)</Label>
        <Input
          id="creditLimit"
          type="number"
          step="0.01"
          {...register("creditLimit", {
            setValueAs: (v) => (v === "" ? null : Number(v)),
          })}
        />
        {errors.creditLimit && (
          <p className="text-sm text-destructive">{errors.creditLimit.message}</p>
        )}
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-3">
        <div className="space-y-2">
          <Label htmlFor="balance">Current outstanding balance</Label>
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
          {card ? "Save changes" : "Add card"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function CreditCardDialog({
  open,
  onOpenChange,
  card,
  defaultCurrency,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  card: CreditCardRow | null;
  defaultCurrency: string;
  onSaved: (card: CreditCardRow) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{card ? "Edit card" : "New credit card"}</DialogTitle>
        </DialogHeader>

        {open && (
          <CreditCardForm
            key={card?.id ?? "new"}
            card={card}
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
