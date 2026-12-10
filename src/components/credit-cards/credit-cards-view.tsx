"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { CreditCard as CreditCardIcon, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { CreditCardDialog } from "@/components/credit-cards/credit-card-dialog";
import { EmiDialog } from "@/components/credit-cards/emi-dialog";
import { deleteCreditCard, deleteCreditCardEmi } from "@/actions/credit-cards";

export type CreditCardEmiRow = {
  id: string;
  name: string;
  purchaseAmount: number | null;
  monthlyAmount: number;
  totalMonths: number;
  monthsRemaining: number;
  lastEmiMonth: Date | null;
};

export type CreditCardRow = {
  id: string;
  name: string;
  creditLimit: number | null;
  availableCredit: number | null;
  currency: string;
  emis: CreditCardEmiRow[];
};

export function CreditCardsView({
  cards,
  onCardsChange: setCards,
  defaultCurrency,
}: {
  cards: CreditCardRow[];
  onCardsChange: Dispatch<SetStateAction<CreditCardRow[]>>;
  defaultCurrency: string;
}) {
  const [cardDialogOpen, setCardDialogOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<CreditCardRow | null>(null);
  const [deletingCard, setDeletingCard] = useState<CreditCardRow | null>(null);

  const [emiDialogOpen, setEmiDialogOpen] = useState(false);
  const [emiCardId, setEmiCardId] = useState<string | null>(null);
  const [editingEmi, setEditingEmi] = useState<CreditCardEmiRow | null>(null);
  const [deletingEmi, setDeletingEmi] = useState<{ cardId: string; emi: CreditCardEmiRow } | null>(
    null,
  );

  function handleCardSaved(saved: CreditCardRow) {
    setCards((prev) => {
      const exists = prev.some((c) => c.id === saved.id);
      if (exists) return prev.map((c) => (c.id === saved.id ? saved : c));
      return [...prev, saved];
    });
  }

  function handleEmiSaved(cardId: string, saved: CreditCardEmiRow) {
    setCards((prev) =>
      prev.map((c) => {
        if (c.id !== cardId) return c;
        const exists = c.emis.some((e) => e.id === saved.id);
        return {
          ...c,
          emis: exists ? c.emis.map((e) => (e.id === saved.id ? saved : e)) : [...c.emis, saved],
        };
      }),
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Credit cards</h3>
        <Button
          onClick={() => {
            setEditingCard(null);
            setCardDialogOpen(true);
          }}
        >
          <Plus className="size-4" />
          Add card
        </Button>
      </div>

      {cards.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border py-20 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CreditCardIcon className="size-6" />
          </span>
          <p className="text-sm text-muted-foreground">
            No credit cards yet — add one to use it when logging expenses.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => {
            return (
              <Card key={card.id}>
                <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
                  <CardTitle className="text-base">{card.name}</CardTitle>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Edit card"
                      onClick={() => {
                        setEditingCard(card);
                        setCardDialogOpen(true);
                      }}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Delete card"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setDeletingCard(card)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-2xl font-bold tracking-tight">
                      {card.creditLimit != null
                        ? `${card.currency} ${card.creditLimit.toFixed(2)}`
                        : "No limit set"}
                    </p>
                    {card.creditLimit != null && (
                      <p className="mt-1 text-sm text-muted-foreground">credit limit</p>
                    )}
                  </div>

                  {card.creditLimit != null && card.availableCredit != null && (
                    <div className="space-y-2">
                      <div className="glass rounded-lg px-3 py-2">
                        <p className="text-sm font-semibold">
                          {card.currency} {card.availableCredit.toFixed(2)}
                        </p>
                        <p className="text-xs text-muted-foreground">available credit</p>
                      </div>
                      <Progress value={(card.availableCredit / card.creditLimit) * 100} />
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-muted-foreground">EMIs</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEmiCardId(card.id);
                          setEditingEmi(null);
                          setEmiDialogOpen(true);
                        }}
                      >
                        <Plus className="size-3.5" />
                        Add EMI
                      </Button>
                    </div>

                    {card.emis.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No active EMIs.</p>
                    ) : (
                      <div className="space-y-3">
                        {card.emis.map((emi) => {
                          const paidPct =
                            ((emi.totalMonths - emi.monthsRemaining) / emi.totalMonths) * 100;
                          return (
                            <div key={emi.id} className="group space-y-1 rounded-lg border p-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <p className="truncate text-sm font-medium">{emi.name}</p>
                                <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label="Edit EMI"
                                    onClick={() => {
                                      setEmiCardId(card.id);
                                      setEditingEmi(emi);
                                      setEmiDialogOpen(true);
                                    }}
                                  >
                                    <Pencil className="size-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label="Delete EMI"
                                    className="text-destructive hover:text-destructive"
                                    onClick={() => setDeletingEmi({ cardId: card.id, emi })}
                                  >
                                    <Trash2 className="size-3.5" />
                                  </Button>
                                </div>
                              </div>
                              <p className="text-xs text-muted-foreground">
                                {card.currency} {emi.monthlyAmount.toFixed(2)}/mo ·{" "}
                                {emi.totalMonths - emi.monthsRemaining} of {emi.totalMonths} paid
                              </p>
                              <Progress value={paidPct} />
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <CreditCardDialog
        open={cardDialogOpen}
        onOpenChange={setCardDialogOpen}
        card={editingCard}
        defaultCurrency={defaultCurrency}
        onSaved={handleCardSaved}
      />

      {emiCardId && (
        <EmiDialog
          open={emiDialogOpen}
          onOpenChange={setEmiDialogOpen}
          creditCardId={emiCardId}
          emi={editingEmi}
          onSaved={(saved) => handleEmiSaved(emiCardId, saved)}
        />
      )}

      <ConfirmDeleteDialog
        open={!!deletingCard}
        onOpenChange={(open) => !open && setDeletingCard(null)}
        title={deletingCard ? `Delete "${deletingCard.name}"?` : undefined}
        description="Its EMIs and the link from past expenses will be removed too."
        onConfirm={async () => {
          if (!deletingCard) return;
          await deleteCreditCard(deletingCard.id);
          toast.success("Card deleted");
          setCards((prev) => prev.filter((c) => c.id !== deletingCard.id));
        }}
      />

      <ConfirmDeleteDialog
        open={!!deletingEmi}
        onOpenChange={(open) => !open && setDeletingEmi(null)}
        title={deletingEmi ? `Delete "${deletingEmi.emi.name}"?` : undefined}
        description="Its tracked progress — months paid off — will be gone for good."
        onConfirm={async () => {
          if (!deletingEmi) return;
          await deleteCreditCardEmi(deletingEmi.emi.id);
          toast.success("EMI deleted");
          setCards((prev) =>
            prev.map((c) =>
              c.id === deletingEmi.cardId
                ? { ...c, emis: c.emis.filter((e) => e.id !== deletingEmi.emi.id) }
                : c,
            ),
          );
        }}
      />
    </div>
  );
}
