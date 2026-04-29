import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import type {
  DateFormatId,
  SortMode,
  ThemePreference,
  ViewMode,
} from "@/lib/types";

export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP" | "JPY" | "AUD" | "CAD";
export type DateFormatOption = {
  id: DateFormatId;
  label: string;
  example: string;
};
export type CurrencyOption = {
  code: CurrencyCode;
  symbol: string;
  label: string;
};
export type ThemePref = ThemePreference;
export type ThemeOption = { id: ThemePref; label: string };

export const CURRENCY_OPTIONS: CurrencyOption[] = [
  { code: "INR", symbol: "₹", label: "Indian Rupee" },
  { code: "USD", symbol: "$", label: "US Dollar" },
  { code: "EUR", symbol: "€", label: "Euro" },
  { code: "GBP", symbol: "£", label: "British Pound" },
  { code: "JPY", symbol: "¥", label: "Japanese Yen" },
  { code: "AUD", symbol: "A$", label: "Australian Dollar" },
  { code: "CAD", symbol: "C$", label: "Canadian Dollar" },
];

export const DATE_FORMATS: DateFormatOption[] = [
  { id: "dd_mmm_hh_mm", label: "Day, month, time", example: "12 Apr, 3:42 PM" },
  { id: "mm_dd_yyyy", label: "Month / Day / Year", example: "04/12/2026" },
  { id: "yyyy_mm_dd", label: "Year-Month-Day (ISO)", example: "2026-04-12" },
];

export const THEME_OPTIONS: ThemeOption[] = [
  { id: "system", label: "System default" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

type Persisted = {
  currencyCode: CurrencyCode;
  dateFormatId: DateFormatId;
  theme: ThemePref;
  viewMode: ViewMode;
  sortMode: SortMode;
  onboardingComplete: boolean;
};

const DEFAULTS: Persisted = {
  currencyCode: "INR",
  dateFormatId: "dd_mmm_hh_mm",
  theme: "system",
  viewMode: "grid",
  sortMode: "date",
  onboardingComplete: false,
};

const STORAGE_KEY = "ledger.settings.v1";

type SettingsContextValue = {
  loaded: boolean;
  // Rich
  currency: CurrencyOption;
  dateFormat: DateFormatOption;
  // Convenience scalars
  currencySymbol: string;
  dateFormatId: DateFormatId;
  theme: ThemePref;
  viewMode: ViewMode;
  sortMode: SortMode;
  onboardingComplete: boolean;
  setCurrency: (code: CurrencyCode) => Promise<void>;
  setDateFormat: (id: DateFormatId) => Promise<void>;
  setTheme: (t: ThemePref) => Promise<void>;
  setViewMode: (v: ViewMode) => Promise<void>;
  setSortMode: (s: SortMode) => Promise<void>;
  setOnboardingComplete: (b: boolean) => Promise<void>;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

function findCurrency(code: CurrencyCode): CurrencyOption {
  return CURRENCY_OPTIONS.find((c) => c.code === code) ?? CURRENCY_OPTIONS[0];
}
function findDateFormat(id: DateFormatId): DateFormatOption {
  return DATE_FORMATS.find((d) => d.id === id) ?? DATE_FORMATS[0];
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Persisted>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<Persisted>;
          setState({ ...DEFAULTS, ...parsed });
        }
      } catch {
        // fall back to defaults
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  const persist = useCallback(async (next: Persisted) => {
    setState(next);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<SettingsContextValue>(() => {
    const currency = findCurrency(state.currencyCode);
    const dateFormat = findDateFormat(state.dateFormatId);
    return {
      loaded,
      currency,
      dateFormat,
      currencySymbol: currency.symbol,
      dateFormatId: dateFormat.id,
      theme: state.theme,
      viewMode: state.viewMode,
      sortMode: state.sortMode,
      onboardingComplete: state.onboardingComplete,
      setCurrency: (code) => persist({ ...state, currencyCode: code }),
      setDateFormat: (id) => persist({ ...state, dateFormatId: id }),
      setTheme: (t) => persist({ ...state, theme: t }),
      setViewMode: (v) => persist({ ...state, viewMode: v }),
      setSortMode: (s) => persist({ ...state, sortMode: s }),
      setOnboardingComplete: (b) =>
        persist({ ...state, onboardingComplete: b }),
    };
  }, [state, loaded, persist]);

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
}
