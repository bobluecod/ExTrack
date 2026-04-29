import React from "react";
import { Text, StyleSheet, TextProps, TextStyle } from "react-native";

import { useColors } from "@/hooks/useColors";

type Variant =
  | "display"
  | "h1"
  | "h2"
  | "h3"
  | "body"
  | "caption"
  | "label"
  | "mono"
  | "monoLg"
  | "monoXl";

type Tone = "default" | "muted" | "primary" | "destructive" | "inverse";

type Props = TextProps & {
  variant?: Variant;
  tone?: Tone;
  weight?: "regular" | "medium" | "semibold" | "bold";
  align?: "left" | "center" | "right";
};

export function AppText({
  variant = "body",
  tone = "default",
  weight,
  align,
  style,
  children,
  ...rest
}: Props) {
  const c = useColors();
  const baseColor =
    tone === "muted"
      ? c.mutedForeground
      : tone === "primary"
      ? c.primary
      : tone === "destructive"
      ? c.destructive
      : tone === "inverse"
      ? c.snackbarForeground
      : c.foreground;

  const variantStyle = STYLES[variant];
  const weightStyle = weight ? WEIGHTS[weight] : undefined;

  return (
    <Text
      {...rest}
      style={[
        variantStyle,
        weightStyle,
        { color: baseColor },
        align ? { textAlign: align } : null,
        style,
      ]}
    >
      {children}
    </Text>
  );
}

const STYLES: Record<Variant, TextStyle> = StyleSheet.create({
  display: {
    fontFamily: "DMSerifDisplay_400Regular",
    fontSize: 36,
    lineHeight: 44,
    letterSpacing: -0.5,
  },
  h1: {
    fontFamily: "DMSerifDisplay_400Regular",
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.3,
  },
  h2: {
    fontFamily: "DMSans_600SemiBold",
    fontSize: 20,
    lineHeight: 26,
  },
  h3: {
    fontFamily: "DMSans_600SemiBold",
    fontSize: 16,
    lineHeight: 22,
  },
  body: {
    fontFamily: "DMSans_400Regular",
    fontSize: 15,
    lineHeight: 22,
  },
  caption: {
    fontFamily: "DMSans_400Regular",
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
  },
  label: {
    fontFamily: "DMSans_500Medium",
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.3,
    textTransform: "uppercase",
  },
  mono: {
    fontFamily: "JetBrainsMono_400Regular",
    fontSize: 14,
    lineHeight: 20,
  },
  monoLg: {
    fontFamily: "JetBrainsMono_500Medium",
    fontSize: 18,
    lineHeight: 24,
  },
  monoXl: {
    fontFamily: "JetBrainsMono_500Medium",
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.4,
  },
}) as Record<Variant, TextStyle>;

const WEIGHTS: Record<NonNullable<Props["weight"]>, TextStyle> = {
  regular: { fontFamily: "DMSans_400Regular" },
  medium: { fontFamily: "DMSans_500Medium" },
  semibold: { fontFamily: "DMSans_600SemiBold" },
  bold: { fontFamily: "DMSans_700Bold" },
};
