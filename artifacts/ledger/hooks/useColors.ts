import { useColorScheme } from "react-native";

import colors from "@/constants/colors";
import { useSettings } from "@/contexts/SettingsContext";

/**
 * Returns the design tokens for the active palette.
 * Honors the user's theme preference (system / light / dark) from SettingsContext.
 */
export function useColors() {
  const systemScheme = useColorScheme();
  let preference: "system" | "light" | "dark" = "system";
  try {
    preference = useSettings().theme;
  } catch {
    // SettingsContext is unavailable during very early bootstrap (e.g. ErrorFallback).
    preference = "system";
  }
  const effective =
    preference === "system" ? systemScheme ?? "light" : preference;
  const palette = effective === "dark" ? colors.dark : colors.light;
  return { ...palette, radius: colors.radius, scheme: effective };
}
