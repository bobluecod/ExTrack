export type AccentSwatch = {
  id: string;
  name: string;
  light: string;
  dark: string;
};

export const ACCENT_SWATCHES: AccentSwatch[] = [
  { id: "slate", name: "Slate", light: "#5B6770", dark: "#8E99A4" },
  { id: "sage", name: "Sage", light: "#7C9070", dark: "#A8BCA0" },
  { id: "terracotta", name: "Terracotta", light: "#B5694D", dark: "#D88E72" },
  { id: "dusty_blue", name: "Dusty Blue", light: "#6F8AA8", dark: "#A0B6CC" },
  { id: "warm_amber", name: "Warm Amber", light: "#C58E3F", dark: "#E0AE6B" },
  { id: "mauve", name: "Mauve", light: "#9A6F87", dark: "#BD96AC" },
  { id: "moss", name: "Moss", light: "#5E7340", dark: "#92A973" },
  { id: "charcoal", name: "Charcoal", light: "#3A3A3C", dark: "#A8A6A1" },
];

export function getAccentByValue(hex: string): AccentSwatch {
  return (
    ACCENT_SWATCHES.find(
      (s) => s.light.toLowerCase() === hex.toLowerCase() ||
             s.dark.toLowerCase() === hex.toLowerCase(),
    ) ?? ACCENT_SWATCHES[0]
  );
}
