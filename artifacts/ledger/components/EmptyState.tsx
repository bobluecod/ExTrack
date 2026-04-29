import React from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "./Typography";
import { LedgerIllustration } from "./LedgerIllustration";
import { useColors } from "@/hooks/useColors";

type Props = {
  title: string;
  subtitle?: string;
  showIllustration?: boolean;
};

export function EmptyState({ title, subtitle, showIllustration }: Props) {
  const c = useColors();
  return (
    <View style={styles.wrap}>
      {showIllustration ? (
        <View style={styles.illoWrap}>
          <LedgerIllustration
            color={c.foreground}
            accent={c.primary}
            mutedColor={c.mutedForeground}
            background={c.card}
            size={140}
          />
        </View>
      ) : null}
      <AppText variant="h3" align="center" style={styles.title}>
        {title}
      </AppText>
      {subtitle ? (
        <AppText variant="body" tone="muted" align="center" style={styles.sub}>
          {subtitle}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingVertical: 56,
  },
  illoWrap: { marginBottom: 24 },
  title: { marginBottom: 6 },
  sub: { maxWidth: 320 },
});
