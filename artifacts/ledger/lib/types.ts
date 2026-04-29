export type Category = {
  id: number;
  name: string;
  description: string;
  colourAccent: string;
  createdAt: number;
  updatedAt: number;
};

export type Expense = {
  id: number;
  categoryId: number;
  name: string;
  amount: number;
  date: number;
  remarks: string | null;
  createdAt: number;
};

export type Receipt = {
  id: number;
  expenseId: number;
  filePath: string;
  addedAt: number;
};

export type CategoryWithStats = Category & {
  totalAmount: number;
  entryCount: number;
};

export type ExpenseWithReceipt = Expense & {
  receipt: Receipt | null;
};

export type SortMode = "date" | "amount_desc" | "amount_asc" | "name";

export type ViewMode = "grid" | "list";

export type ThemePreference = "system" | "light" | "dark";

export type DateFormatId = "dd_mmm_hh_mm" | "mm_dd_yyyy" | "yyyy_mm_dd";
