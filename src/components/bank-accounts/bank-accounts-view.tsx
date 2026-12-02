"use client";

import { useState } from "react";
import { Landmark, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { BankAccountDialog } from "@/components/bank-accounts/bank-account-dialog";
import { deleteBankAccount } from "@/actions/bank-accounts";

export type BankAccountRow = {
  id: string;
  name: string;
  balance: number;
  currency: string;
};

export function BankAccountsView({
  accounts: initialAccounts,
  defaultCurrency,
}: {
  accounts: BankAccountRow[];
  defaultCurrency: string;
}) {
  const [accounts, setAccounts] = useState(initialAccounts);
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

      {accounts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border py-20 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Landmark className="size-6" />
          </span>
          <p className="text-sm text-muted-foreground">
            No bank accounts yet — add one to use it when logging transactions.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((account) => (
            <Card key={account.id}>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
                <CardTitle className="text-base">{account.name}</CardTitle>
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
      )}

      <BankAccountDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        account={editing}
        defaultCurrency={defaultCurrency}
        onSaved={handleSaved}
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
