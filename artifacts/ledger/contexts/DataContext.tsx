import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ensureReceiptDir,
  getDb,
  getOverallStats,
  listCategoriesWithStats,
  subscribe,
} from "@/lib/db";
import type { CategoryWithStats } from "@/lib/types";

type DataContextValue = {
  categories: CategoryWithStats[];
  totalAcrossAll: number;
  totalEntries: number;
  ready: boolean;
  refresh: () => Promise<void>;
};

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [categories, setCategories] = useState<CategoryWithStats[]>([]);
  const [totals, setTotals] = useState({ total: 0, count: 0 });
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    const [cats, stats] = await Promise.all([
      listCategoriesWithStats(),
      getOverallStats(),
    ]);
    setCategories(cats);
    setTotals(stats);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await getDb();
        await ensureReceiptDir();
        if (!active) return;
        await refresh();
      } catch (err) {
        console.warn("Ledger init failed:", err);
      }
      if (!active) return;
      setReady(true);
    })();
    const unsub = subscribe(() => {
      void refresh();
    });
    return () => {
      active = false;
      unsub();
    };
  }, [refresh]);

  const value = useMemo<DataContextValue>(
    () => ({
      categories,
      totalAcrossAll: totals.total,
      totalEntries: totals.count,
      ready,
      refresh,
    }),
    [categories, totals, ready, refresh],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used within DataProvider");
  return ctx;
}
