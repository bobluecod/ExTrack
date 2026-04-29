import { Platform } from "react-native";
import * as SQLite from "expo-sqlite";
import * as FileSystem from "expo-file-system/legacy";

const FS_AVAILABLE = Platform.OS !== "web";

import type {
  Category,
  CategoryWithStats,
  Expense,
  ExpenseWithReceipt,
  Receipt,
} from "./types";

const DB_NAME = "ledger.db";
const SCHEMA_VERSION = 1;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = (async () => {
    const db = await SQLite.openDatabaseAsync(DB_NAME);
    try {
      await db.execAsync("PRAGMA journal_mode = WAL;");
    } catch {
      // WAL is unsupported in some environments (e.g. web/OPFS); ignore.
    }
    await db.execAsync("PRAGMA foreign_keys = ON;");
    await runMigrations(db);
    return db;
  })().catch((err) => {
    dbPromise = null;
    throw err;
  });
  return dbPromise;
}

async function runMigrations(db: SQLite.SQLiteDatabase) {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS schema_version (
      version INTEGER PRIMARY KEY
    );
  `);
  const row = await db.getFirstAsync<{ version: number }>(
    "SELECT version FROM schema_version LIMIT 1;",
  );
  const current = row?.version ?? 0;

  if (current < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        colour_accent TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS expenses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        amount REAL NOT NULL,
        date INTEGER NOT NULL,
        remarks TEXT,
        created_at INTEGER NOT NULL,
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category_id);
      CREATE TABLE IF NOT EXISTS receipts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        expense_id INTEGER NOT NULL,
        file_path TEXT NOT NULL,
        added_at INTEGER NOT NULL,
        FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_receipts_expense ON receipts(expense_id);
    `);
  }

  // Future migration hooks would go here:
  // if (current < 2) { ... }

  if (current !== SCHEMA_VERSION) {
    await db.runAsync("DELETE FROM schema_version;");
    await db.runAsync("INSERT INTO schema_version (version) VALUES (?);", [
      SCHEMA_VERSION,
    ]);
  }
}

// ---------------------------------------------------------------------------
// Reactive subscription system — simple in-process pub/sub so UI updates when
// data changes (mirrors the role of Room's Flow-based queries).
// ---------------------------------------------------------------------------

type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify() {
  for (const l of Array.from(listeners)) l();
}

// ---------------------------------------------------------------------------
// Row mappers
// ---------------------------------------------------------------------------

type CategoryRow = {
  id: number;
  name: string;
  description: string;
  colour_accent: string;
  created_at: number;
  updated_at: number;
};

type ExpenseRow = {
  id: number;
  category_id: number;
  name: string;
  amount: number;
  date: number;
  remarks: string | null;
  created_at: number;
};

type ReceiptRow = {
  id: number;
  expense_id: number;
  file_path: string;
  added_at: number;
};

function mapCategory(r: CategoryRow): Category {
  return {
    id: r.id,
    name: r.name,
    description: r.description,
    colourAccent: r.colour_accent,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapExpense(r: ExpenseRow): Expense {
  return {
    id: r.id,
    categoryId: r.category_id,
    name: r.name,
    amount: r.amount,
    date: r.date,
    remarks: r.remarks,
    createdAt: r.created_at,
  };
}

function mapReceipt(r: ReceiptRow): Receipt {
  return {
    id: r.id,
    expenseId: r.expense_id,
    filePath: r.file_path,
    addedAt: r.added_at,
  };
}

// ---------------------------------------------------------------------------
// Category operations
// ---------------------------------------------------------------------------

export async function listCategoriesWithStats(): Promise<CategoryWithStats[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<
    CategoryRow & { total_amount: number | null; entry_count: number | null }
  >(
    `SELECT c.*,
            COALESCE(SUM(e.amount), 0) AS total_amount,
            COUNT(e.id) AS entry_count
       FROM categories c
       LEFT JOIN expenses e ON e.category_id = c.id
       GROUP BY c.id
       ORDER BY c.updated_at DESC, c.id DESC;`,
  );
  return rows.map((r) => ({
    ...mapCategory(r),
    totalAmount: r.total_amount ?? 0,
    entryCount: r.entry_count ?? 0,
  }));
}

export async function getCategory(id: number): Promise<Category | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<CategoryRow>(
    "SELECT * FROM categories WHERE id = ?;",
    [id],
  );
  return row ? mapCategory(row) : null;
}

export async function createCategory(input: {
  name: string;
  description: string;
  colourAccent: string;
}): Promise<number> {
  const db = await getDb();
  const now = Date.now();
  const result = await db.runAsync(
    `INSERT INTO categories (name, description, colour_accent, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?);`,
    [input.name, input.description, input.colourAccent, now, now],
  );
  notify();
  return result.lastInsertRowId;
}

export async function updateCategory(
  id: number,
  input: { name: string; description: string; colourAccent: string },
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE categories
        SET name = ?, description = ?, colour_accent = ?, updated_at = ?
      WHERE id = ?;`,
    [input.name, input.description, input.colourAccent, Date.now(), id],
  );
  notify();
}

export async function touchCategory(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync("UPDATE categories SET updated_at = ? WHERE id = ?;", [
    Date.now(),
    id,
  ]);
}

export async function deleteCategory(id: number): Promise<void> {
  const db = await getDb();
  // Collect receipt files for cascade cleanup before deletion.
  const receipts = await db.getAllAsync<ReceiptRow>(
    `SELECT r.* FROM receipts r
       JOIN expenses e ON e.id = r.expense_id
      WHERE e.category_id = ?;`,
    [id],
  );
  await db.runAsync("DELETE FROM categories WHERE id = ?;", [id]);
  await Promise.all(
    receipts.map((r) =>
      FileSystem.deleteAsync(r.file_path, { idempotent: true }).catch(
        () => undefined,
      ),
    ),
  );
  notify();
}

// ---------------------------------------------------------------------------
// Expense operations
// ---------------------------------------------------------------------------

export async function listExpensesWithReceipts(
  categoryId: number,
): Promise<ExpenseWithReceipt[]> {
  const db = await getDb();
  const expenseRows = await db.getAllAsync<ExpenseRow>(
    "SELECT * FROM expenses WHERE category_id = ? ORDER BY date DESC, id DESC;",
    [categoryId],
  );
  const receiptRows = await db.getAllAsync<ReceiptRow>(
    `SELECT r.* FROM receipts r
       JOIN expenses e ON e.id = r.expense_id
      WHERE e.category_id = ?;`,
    [categoryId],
  );
  const receiptMap = new Map<number, Receipt>();
  for (const r of receiptRows) receiptMap.set(r.expense_id, mapReceipt(r));
  return expenseRows.map((e) => ({
    ...mapExpense(e),
    receipt: receiptMap.get(e.id) ?? null,
  }));
}

export async function getCategoryStats(
  categoryId: number,
): Promise<{ total: number; count: number }> {
  const db = await getDb();
  const row = await db.getFirstAsync<{
    total: number | null;
    count: number | null;
  }>(
    "SELECT COALESCE(SUM(amount),0) AS total, COUNT(*) AS count FROM expenses WHERE category_id = ?;",
    [categoryId],
  );
  return { total: row?.total ?? 0, count: row?.count ?? 0 };
}

export async function getOverallStats(): Promise<{
  total: number;
  count: number;
}> {
  const db = await getDb();
  const row = await db.getFirstAsync<{
    total: number | null;
    count: number | null;
  }>("SELECT COALESCE(SUM(amount),0) AS total, COUNT(*) AS count FROM expenses;");
  return { total: row?.total ?? 0, count: row?.count ?? 0 };
}

export async function createExpense(input: {
  categoryId: number;
  name: string;
  amount: number;
  date: number;
  remarks: string | null;
  receiptUri?: string | null;
}): Promise<number> {
  const db = await getDb();
  const now = Date.now();
  let expenseId = 0;
  await db.withTransactionAsync(async () => {
    const result = await db.runAsync(
      `INSERT INTO expenses (category_id, name, amount, date, remarks, created_at)
       VALUES (?, ?, ?, ?, ?, ?);`,
      [
        input.categoryId,
        input.name,
        input.amount,
        input.date,
        input.remarks,
        now,
      ],
    );
    expenseId = result.lastInsertRowId;
    if (input.receiptUri) {
      await db.runAsync(
        `INSERT INTO receipts (expense_id, file_path, added_at) VALUES (?, ?, ?);`,
        [expenseId, input.receiptUri, now],
      );
    }
    await db.runAsync("UPDATE categories SET updated_at = ? WHERE id = ?;", [
      now,
      input.categoryId,
    ]);
  });
  notify();
  return expenseId;
}

export async function updateExpense(input: {
  id: number;
  categoryId: number;
  name: string;
  amount: number;
  date: number;
  remarks: string | null;
  receiptUri?: string | null; // new receipt to attach (already copied)
  removeReceipt?: boolean; // explicit removal request
}): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE expenses
          SET name = ?, amount = ?, date = ?, remarks = ?
        WHERE id = ?;`,
      [input.name, input.amount, input.date, input.remarks, input.id],
    );

    if (input.removeReceipt || input.receiptUri) {
      const existing = await db.getAllAsync<ReceiptRow>(
        "SELECT * FROM receipts WHERE expense_id = ?;",
        [input.id],
      );
      for (const r of existing) {
        await FileSystem.deleteAsync(r.file_path, { idempotent: true }).catch(
          () => undefined,
        );
      }
      await db.runAsync("DELETE FROM receipts WHERE expense_id = ?;", [
        input.id,
      ]);
      if (input.receiptUri) {
        await db.runAsync(
          `INSERT INTO receipts (expense_id, file_path, added_at) VALUES (?, ?, ?);`,
          [input.id, input.receiptUri, Date.now()],
        );
      }
    }

    await db.runAsync("UPDATE categories SET updated_at = ? WHERE id = ?;", [
      Date.now(),
      input.categoryId,
    ]);
  });
  notify();
}

export async function deleteExpense(id: number): Promise<void> {
  const db = await getDb();
  const receipts = await db.getAllAsync<ReceiptRow>(
    "SELECT * FROM receipts WHERE expense_id = ?;",
    [id],
  );
  await db.runAsync("DELETE FROM expenses WHERE id = ?;", [id]);
  await Promise.all(
    receipts.map((r) =>
      FileSystem.deleteAsync(r.file_path, { idempotent: true }).catch(
        () => undefined,
      ),
    ),
  );
  notify();
}

export async function getExpense(
  id: number,
): Promise<ExpenseWithReceipt | null> {
  const db = await getDb();
  const e = await db.getFirstAsync<ExpenseRow>(
    "SELECT * FROM expenses WHERE id = ?;",
    [id],
  );
  if (!e) return null;
  const r = await db.getFirstAsync<ReceiptRow>(
    "SELECT * FROM receipts WHERE expense_id = ? ORDER BY id DESC LIMIT 1;",
    [id],
  );
  return { ...mapExpense(e), receipt: r ? mapReceipt(r) : null };
}

// ---------------------------------------------------------------------------
// Receipt file storage helpers
// ---------------------------------------------------------------------------

const RECEIPT_DIR = FS_AVAILABLE
  ? `${FileSystem.documentDirectory}receipts/`
  : "";

export async function ensureReceiptDir(): Promise<void> {
  if (!FS_AVAILABLE) return;
  const info = await FileSystem.getInfoAsync(RECEIPT_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(RECEIPT_DIR, { intermediates: true });
  }
}

export async function copyReceiptToInternal(srcUri: string): Promise<string> {
  if (!FS_AVAILABLE) return srcUri;
  await ensureReceiptDir();
  const ext = guessExtension(srcUri);
  const filename = `r_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 8)}${ext}`;
  const dest = `${RECEIPT_DIR}${filename}`;
  await FileSystem.copyAsync({ from: srcUri, to: dest });
  return dest;
}

function guessExtension(uri: string): string {
  const m = uri.match(/\.(jpe?g|png|heic|webp)(\?|$)/i);
  if (m) return `.${m[1].toLowerCase()}`;
  return ".jpg";
}

// ---------------------------------------------------------------------------
// Reset
// ---------------------------------------------------------------------------

export async function resetDatabase(): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM receipts;");
    await db.runAsync("DELETE FROM expenses;");
    await db.runAsync("DELETE FROM categories;");
  });
  // Wipe receipt files on disk.
  try {
    const info = await FileSystem.getInfoAsync(RECEIPT_DIR);
    if (info.exists) {
      await FileSystem.deleteAsync(RECEIPT_DIR, { idempotent: true });
    }
    await ensureReceiptDir();
  } catch {
    // ignore
  }
  notify();
}
