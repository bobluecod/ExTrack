import type { DateFormatId } from "./types";

export function formatCurrency(amount: number, symbol: string): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const formatted = Math.abs(safeAmount).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const sign = safeAmount < 0 ? "-" : "";
  return `${sign}${symbol} ${formatted}`;
}

export function formatAmountInputValue(text: string): string {
  // Allow only digits and a single decimal point, max 2 decimals.
  const cleaned = text.replace(/[^0-9.]/g, "");
  const parts = cleaned.split(".");
  if (parts.length === 1) return parts[0];
  return `${parts[0]}.${parts.slice(1).join("").slice(0, 2)}`;
}

export function parseAmount(text: string): number {
  const n = Number.parseFloat(text);
  return Number.isFinite(n) ? n : 0;
}

const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function pad(n: number) {
  return n < 10 ? `0${n}` : `${n}`;
}

export function formatDate(timestamp: number, format: DateFormatId): string {
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return "";
  switch (format) {
    case "mm_dd_yyyy":
      return `${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()}`;
    case "yyyy_mm_dd":
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    case "dd_mmm_hh_mm":
    default: {
      const hours24 = d.getHours();
      const minutes = pad(d.getMinutes());
      const ampm = hours24 >= 12 ? "PM" : "AM";
      const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
      return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}, ${hours12}:${minutes} ${ampm}`;
    }
  }
}

export function formatDateOnly(timestamp: number): string {
  const d = new Date(timestamp);
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

export function pluralize(n: number, singular: string, plural?: string): string {
  if (n === 1) return `${n} ${singular}`;
  return `${n} ${plural ?? `${singular}s`}`;
}
