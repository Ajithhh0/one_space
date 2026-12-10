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
    watch,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<CreditCardInput>({
    resolver: zodResolver(creditCardSchema),
    defaultValues: card
      ? {
          name: card.name,
          creditLimit: card.creditLimit,
          availableCredit: card.availableCredit,
          currency: card.currency,
        }
      : { name: "", creditLimit: null, availableCredit: null, currency: defaultCurrency },
  });

  const creditLimit = watch("creditLimit");

  async function onSubmit(data: CreditCardInput) {
    try {
      if (card) {
        // The field is pre-filled with the card's current value when
        // editing, so a blank submission is never actually reachable here
        // — "the user never touched it" is what should mean "let the
        // limit change shift it automatically", not "resubmit the old
        // number as an explicit override". Treat an untouched field the
        // same as blank.
        const saved = await updateCreditCard(card.id, {
          ...data,
          availableCredit: dirtyFields.availableCredit ? data.availableCredit : null,
        });
        toast.success("Card updated");
        onSaved({ ...saved, emis: card.emis });
      } else {
        const saved = await createCreditCard(data);
        toast.success("Card added");
        onSaved(saved);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong. Please try again.");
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

      {creditLimit != null && (
        <div className="space-y-2">
          <Label htmlFor="availableCredit">Available credit</Label>
          <Input
            id="availableCredit"
            type="number"
            step="0.01"
            placeholder={String(creditLimit)}
            {...register("availableCredit", {
              setValueAs: (v) => (v === "" ? null : Number(v)),
            })}
          />
          <p className="text-sm text-muted-foreground">
            How much credit is left on this card right now — updates automatically as you log
            card purchases and bill payments. Leave blank for the full limit (nothing owed yet).
          </p>
          {errors.availableCredit && (
            <p className="text-sm text-destructive">{errors.availableCredit.message}</p>
          )}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="currency">Currency</Label>
        <Input id="currency" maxLength={3} className="w-20 uppercase" {...register("currency")} />
        {errors.currency && <p className="text-sm text-destructive">{errors.currency.message}</p>}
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
