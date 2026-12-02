"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { Banknote, Landmark, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { BankAccountDialog } from "@/components/bank-accounts/bank-account-dialog";
import { CashBalanceDialog } from "@/components/bank-accounts/cash-balance-dialog";
import { deleteBankAccount } from "@/actions/bank-accounts";

export type BankAccountRow = {
  id: string;
  name: string;
  balance: number;
  currency: string;
};

export function BankAccountsView({
  accounts,
  onAccountsChange: setAccounts,
  cashBalance,
  onCashBalanceChange: setCashBalance,
  defaultCurrency,
}: {
  accounts: BankAccountRow[];
  onAccountsChange: Dispatch<SetStateAction<BankAccountRow[]>>;
  cashBalance: number;
  onCashBalanceChange: Dispatch<SetStateAction<number>>;
  defaultCurrency: string;
}) {
  const [cashDialogOpen, setCashDialogOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<BankAccountRow | null>(null);
  const [deleting, setDeleting] = useState<BankAccountRow | null>(null);

  function handleSaved(saved: BankAccountRow) {
    setAccounts((prev) => {
      const exists = prev.some((a) => a.id === saved.id);
      if (exists) return prev.map((a) => (a.id === saved.id ? saved : a));
      return [...prev, saved];
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Bank accounts</h3>
        <Button
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="size-4" />
          Add account
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <Banknote className="size-4 text-muted-foreground" />
              Cash
            </CardTitle>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Edit cash balance"
              onClick={() => setCashDialogOpen(true)}
            >
              <Pencil className="size-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tracking-tight">
              {defaultCurrency} {cashBalance.toFixed(2)}
            </p>
          </CardContent>
        </Card>

        {accounts.map((account) => (
          <Card key={account.id}>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <Landmark className="size-4 text-muted-foreground" />
                {account.name}
              </CardTitle>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Edit account"
                  onClick={() => {
                    setEditing(account);
                    setDialogOpen(true);
                  }}
                >
                  <Pencil className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Delete account"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleting(account)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold tracking-tight">
                {account.currency} {account.balance.toFixed(2)}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <BankAccountDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        account={editing}
        defaultCurrency={defaultCurrency}
        onSaved={handleSaved}
      />

      <CashBalanceDialog
        open={cashDialogOpen}
        onOpenChange={setCashDialogOpen}
        balance={cashBalance}
        onSaved={setCashBalance}
      />

      <ConfirmDeleteDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={deleting ? `Delete "${deleting.name}"?` : undefined}
        description="Past transactions logged against it keep their amount but lose the account link."
        onConfirm={async () => {
          if (!deleting) return;
          await deleteBankAccount(deleting.id);
          toast.success("Account deleted");
          setAccounts((prev) => prev.filter((a) => a.id !== deleting.id));
        }}
      />
    </div>
  );
}
