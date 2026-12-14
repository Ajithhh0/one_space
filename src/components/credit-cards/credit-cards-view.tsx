"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { CreditCard as CreditCardIcon, Info, Pencil, Plus, Trash2, Wifi } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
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

// Purely decorative — stands in for a real card face since no actual card
// number/network is stored. Picked by position so each card keeps a stable
// color across renders without needing to hash its id.
const cardFaceGradients = [
  "from-violet-600 via-fuchsia-600 to-pink-600",
  "from-blue-600 via-cyan-600 to-teal-500",
  "from-amber-600 via-orange-600 to-rose-600",
  "from-emerald-600 via-teal-600 to-cyan-600",
];

function StatTile({
  label,
  tooltip,
  value,
}: {
  label: string;
  tooltip: string;
  value: string;
}) {
  return (
    <div className="glass rounded-lg px-3 py-2">
      <div className="flex items-center gap-1 text-xs text-muted-foreground">
        <span>{label}</span>
        <Tooltip>
          <TooltipTrigger
            type="button"
            aria-label={`What is "${label}"?`}
            className="text-muted-foreground/70 hover:text-foreground"
          >
            <Info className="size-3" />
          </TooltipTrigger>
          <TooltipContent>{tooltip}</TooltipContent>
        </Tooltip>
      </div>
      <p className="text-sm font-semibold">{value}</p>
    </div>
  );
}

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
          {cards.map((card, index) => {
            const gradient = cardFaceGradients[index % cardFaceGradients.length];
            return (
              <Card key={card.id}>
                <CardContent className="space-y-4">
                  <div
                    className={`relative overflow-hidden rounded-lg bg-gradient-to-br ${gradient} p-4 text-white shadow-lg`}
                  >
                    <div className="flex items-start justify-between">
                      <Wifi className="size-5 rotate-90 text-white/80" />
                      <div className="-mr-1.5 -mt-1.5 flex items-center gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Edit card"
                          className="text-white hover:bg-white/15 hover:text-white"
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
                          className="text-white hover:bg-white/15 hover:text-white"
                          onClick={() => setDeletingCard(card)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </div>
                    <p className="mt-5 font-mono text-sm tracking-[0.2em] text-white/70">
                      •••• •••• •••• ••••
                    </p>
                    <p className="mt-3 truncate text-base font-semibold">{card.name}</p>
                  </div>

                  {card.creditLimit == null ? (
                    <p className="text-sm text-muted-foreground">No limit set</p>
                  ) : (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <StatTile
                          label="Credit limit"
                          tooltip="The total amount the bank lets you charge to this card."
                          value={`${card.currency} ${card.creditLimit.toFixed(2)}`}
                        />
                        {card.availableCredit != null && (
                          <>
                            <StatTile
                              label="Available credit"
                              tooltip="How much credit is left right now — goes down when you log a purchase on this card, goes back up when you log a payment against its bill."
                              value={`${card.currency} ${card.availableCredit.toFixed(2)}`}
                            />
                            <StatTile
                              label="Used"
                              tooltip="Credit limit minus available credit — what you currently owe on this card."
                              value={`${card.currency} ${(card.creditLimit - card.availableCredit).toFixed(2)}`}
                            />
                            {(() => {
                              const activeEmis = card.emis.filter((e) => e.monthsRemaining > 0);
                              if (activeEmis.length === 0) return null;
                              const monthlyTotal = activeEmis.reduce(
                                (sum, e) => sum + e.monthlyAmount,
                                0,
                              );
                              return (
                                <StatTile
                                  label="Monthly EMIs"
                                  tooltip="Total of this month's installments across all EMIs still being paid off on this card."
                                  value={`${card.currency} ${monthlyTotal.toFixed(2)}`}
                                />
                              );
                            })()}
                          </>
                        )}
                      </div>
                      {card.availableCredit != null && (
                        <Progress value={(card.availableCredit / card.creditLimit) * 100} />
                      )}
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
