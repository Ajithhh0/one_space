import * as XLSX from "xlsx";
import { format } from "date-fns";
import { paymentMethodLabels, type PaymentMethod } from "@/lib/validations/expense";

export type ExportableTransaction = {
  id: string;
  type: "EXPENSE" | "INCOME";
  amount: number;
  currency: string;
  category: string;
  paymentMethod: PaymentMethod;
  note: string | null;
  date: Date;
};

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
      Type: t.type === "INCOME" ? "Income" : "Expense",
      Category: t.category,
      "Payment method": paymentMethodLabels[t.paymentMethod],
      Note: t.note ?? "",
      Amount: t.amount,
      Currency: t.currency,
      Balance: running,
    };
  });

  rows.push({
    Date: "",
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
