"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { HandCoins, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { LoanDialog } from "@/components/loans/loan-dialog";
import { deleteLoan } from "@/actions/loans";

export type LoanRow = {
  id: string;
  name: string;
  principal: number;
  emiAmount: number;
  totalMonths: number;
  monthsRemaining: number;
  /** Actual amount paid so far — kept live by expenses logged against this loan's category. */
  totalPaid: number;
  currency: string;
};

export function LoansView({
  loans,
  onLoansChange: setLoans,
  defaultCurrency,
}: {
  loans: LoanRow[];
  onLoansChange: Dispatch<SetStateAction<LoanRow[]>>;
  defaultCurrency: string;
}) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<LoanRow | null>(null);
  const [deleting, setDeleting] = useState<LoanRow | null>(null);

  function handleSaved(saved: LoanRow) {
    setLoans((prev) => {
      const exists = prev.some((l) => l.id === saved.id);
      if (exists) return prev.map((l) => (l.id === saved.id ? saved : l));
      return [...prev, saved];
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Loans</h3>
        <Button
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="size-4" />
          Add loan
        </Button>
      </div>

      {loans.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border py-20 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <HandCoins className="size-6" />
          </span>
          <p className="text-sm text-muted-foreground">
            No loans yet — add one to track its EMI and remaining tenure.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {loans.map((loan) => {
            const paidMonths = loan.totalMonths - loan.monthsRemaining;
            const paidPct = (paidMonths / loan.totalMonths) * 100;

            return (
              <Card key={loan.id}>
                <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
                  <CardTitle className="text-base">{loan.name}</CardTitle>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Edit loan"
                      onClick={() => {
                        setEditing(loan);
                        setDialogOpen(true);
                      }}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Delete loan"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setDeleting(loan)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-2xl font-bold tracking-tight">
                      {loan.currency} {loan.principal.toFixed(2)}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">principal</p>
                  </div>

                  <div className="glass rounded-lg px-3 py-2">
                    <p className="text-sm font-semibold">
                      {loan.currency} {loan.totalPaid.toFixed(2)}
                    </p>
                    <p className="text-xs text-muted-foreground">paid so far</p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      {loan.currency} {loan.emiAmount.toFixed(2)}/mo · {paidMonths} of{" "}
                      {loan.totalMonths} months paid
                    </p>
                    <Progress value={paidPct} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <LoanDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        loan={editing}
        defaultCurrency={defaultCurrency}
        onSaved={handleSaved}
      />

      <ConfirmDeleteDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={deleting ? `Delete "${deleting.name}"?` : undefined}
        description="Its tracked progress — amount paid and months remaining — will be gone for good."
        onConfirm={async () => {
          if (!deleting) return;
          await deleteLoan(deleting.id);
          toast.success("Loan deleted");
          setLoans((prev) => prev.filter((l) => l.id !== deleting.id));
        }}
      />
    </div>
  );
}
