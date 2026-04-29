import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

import { getDb, listExpensesWithReceipts, listCategoriesWithStats } from "./db";
import { formatDateOnly } from "./format";

function escapeCsv(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const s = String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function toCsv(headers: string[], rows: (string | number | null)[][]): string {
  const lines = [headers.map(escapeCsv).join(",")];
  for (const row of rows) lines.push(row.map(escapeCsv).join(","));
  return lines.join("\n");
}

async function writeAndShare(filename: string, content: string): Promise<void> {
  const path = `${FileSystem.cacheDirectory}${filename}`;
  await FileSystem.writeAsStringAsync(path, content, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(path, {
      mimeType: "text/csv",
      dialogTitle: filename,
      UTI: "public.comma-separated-values-text",
    });
  }
}

export async function exportAllAsCsv(currencySymbol: string): Promise<void> {
  const categories = await listCategoriesWithStats();
  const headers = [
    "Category",
    "Category Description",
    "Expense Name",
    `Amount (${currencySymbol})`,
    "Date",
    "Remarks",
  ];
  const rows: (string | number | null)[][] = [];
  for (const c of categories) {
    const expenses = await listExpensesWithReceipts(c.id);
    if (expenses.length === 0) {
      rows.push([c.name, c.description, "", "", "", ""]);
      continue;
    }
    for (const e of expenses) {
      rows.push([
        c.name,
        c.description,
        e.name,
        e.amount.toFixed(2),
        formatDateOnly(e.date),
        e.remarks ?? "",
      ]);
    }
  }
  const csv = toCsv(headers, rows);
  const ts = formatDateOnly(Date.now()).replace(/\s/g, "_");
  await writeAndShare(`ledger_export_${ts}.csv`, csv);
}

export async function exportCategoryAsCsv(
  categoryId: number,
  categoryName: string,
  currencySymbol: string,
): Promise<void> {
  const expenses = await listExpensesWithReceipts(categoryId);
  const headers = [
    "Expense Name",
    `Amount (${currencySymbol})`,
    "Date",
    "Remarks",
  ];
  const rows = expenses.map((e) => [
    e.name,
    e.amount.toFixed(2),
    formatDateOnly(e.date),
    e.remarks ?? "",
  ]);
  const csv = toCsv(headers, rows);
  const safeName = categoryName.replace(/[^a-z0-9]+/gi, "_").toLowerCase();
  const ts = formatDateOnly(Date.now()).replace(/\s/g, "_");
  await writeAndShare(`${safeName}_${ts}.csv`, csv);
  // Suppress unused-variable warnings if helpers tree-shake.
  void getDb;
}
