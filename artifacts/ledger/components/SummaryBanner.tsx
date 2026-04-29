import React from "react";
import { StyleSheet, View } from "react-native";

import { AmountText } from "./AmountText";
import { AppText } from "./Typography";
import { useColors } from "@/hooks/useColors";
import { pluralize } from "@/lib/format";

type Props = {
  total: number;
  entryCount: number;
};

export function SummaryBanner({ total, entryCount }: Props) {
  const c = useColors();
  return (
    <View
      style={[
        styles.wrap,
        {
          backgroundColor: c.card,
          borderColor: c.border,
          borderRadius: c.radius,
        },
      ]}
    >
      <View style={styles.left}>
        <AppText variant="label" tone="muted">
          Total Spent
        </AppText>
        <AmountText
          amount={total}
          variant="monoXl"
          animate
          style={{ marginTop: 4 }}
        />
        <AppText variant="caption" tone="muted" style={{ marginTop: 4 }}>
          across all categories
        </AppText>
      </View>
      <View style={[styles.divider, { backgroundColor: c.border }]} />
      <View style={styles.right}>
        <AppText variant="label" tone="muted">
          Entries
        </AppText>
        <AppText
          variant="monoLg"
          weight="medium"
          style={[{ marginTop: 4, fontFamily: "JetBrainsMono_500Medium" }]}
        >
          {entryCount}
        </AppText>
        <AppText variant="caption" tone="muted" style={{ marginTop: 4 }}>
          {pluralize(entryCount, "record", "records")}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "stretch",
    padding: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  left: { flex: 2, justifyContent: "center" },
  right: { flex: 1, justifyContent: "center", paddingLeft: 16 },
  divider: { width: StyleSheet.hairlineWidth, marginHorizontal: 4 },
});
