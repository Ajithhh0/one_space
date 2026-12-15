import * as XLSX from "xlsx";
import { format } from "date-fns";
import { paymentSourceLabels, type PaymentSource } from "@/lib/validations/expense";

export type ExportableTransaction = {
  id: string;
  type: "EXPENSE" | "INCOME";
  amount: number;
  currency: string;
  category: { name: string } | null;
  paymentSource: PaymentSource;
  bankAccount: { name: string } | null;
  creditCard: { name: string } | null;
  note: string | null;
  date: Date;
};

function paymentSourceLabel(t: ExportableTransaction) {
  if (t.paymentSource === "BANK_ACCOUNT") return t.bankAccount?.name ?? paymentSourceLabels.BANK_ACCOUNT;
  if (t.paymentSource === "CREDIT_CARD") return t.creditCard?.name ?? paymentSourceLabels.CREDIT_CARD;
  return paymentSourceLabels.CASH;
}

/**
 * Only ever writes workbooks built from our own data — never call
 * XLSX.read/readFile on untrusted input with this library (see known
 * SheetJS CVEs in the parsing path, not exercised here).
 */
export function exportTransactionsToExcel(
  transactions: ExportableTransaction[],
  filenamePrefix = "transactions",
) {
  // Chronological order (oldest first) so the running balance reads
  // top-to-bottom like a bank statement.
  const chronological = [...transactions].sort((a, b) => a.date.getTime() - b.date.getTime());

  type Row = {
    Date: string;
    Time: string;
    Type: string;
    Category: string;
    "Payment method": string;
    Note: string;
    Amount: number | "";
    Currency: string;
    Balance: number;
  };

  let running = 0;
  const rows: Row[] = chronological.map((t) => {
    running += t.type === "INCOME" ? t.amount : -t.amount;
    return {
      Date: format(t.date, "yyyy-MM-dd"),
      Time: format(t.date, "HH:mm"),
      Type: t.type === "INCOME" ? "Income" : "Expense",
      Category: t.category?.name ?? "Uncategorized",
      "Payment method": paymentSourceLabel(t),
      Note: t.note ?? "",
      Amount: t.amount,
      Currency: t.currency,
      Balance: running,
    };
  });

  rows.push({
    Date: "",
    Time: "",
    Type: "",
    Category: "TOTAL BALANCE",
    "Payment method": "",
    Note: "",
    Amount: "",
    Currency: chronological[0]?.currency ?? "",
    Balance: running,
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet["!cols"] = [
    { wch: 12 },
    { wch: 8 },
    { wch: 10 },
    { wch: 18 },
    { wch: 14 },
    { wch: 30 },
    { wch: 12 },
    { wch: 10 },
    { wch: 12 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Transactions");

  const datestamp = format(new Date(), "yyyy-MM-dd");
  XLSX.writeFile(workbook, `${filenamePrefix}-${datestamp}.xlsx`);
}
