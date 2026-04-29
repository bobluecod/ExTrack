import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
} from "react-native-reanimated";

import { AmountText } from "./AmountText";
import { AppText } from "./Typography";
import type { CategoryWithStats } from "@/lib/types";
import { useColors } from "@/hooks/useColors";
import { haptics } from "@/lib/haptics";
import { pluralize } from "@/lib/format";

type Props = {
  category: CategoryWithStats;
  index: number;
  mode: "grid" | "list";
  onPress: () => void;
  onLongPress: () => void;
};

export function CategoryCard({
  category,
  index,
  mode,
  onPress,
  onLongPress,
}: Props) {
  const c = useColors();
  const handlePress = () => {
    haptics.light();
    onPress();
  };
  const handleLongPress = () => {
    haptics.medium();
    onLongPress();
  };

  const enter = FadeInDown.delay(index * 50)
    .duration(280)
    .easing(Easing.out(Easing.quad));

  if (mode === "grid") {
    return (
      <Animated.View entering={enter} style={styles.gridSlot}>
        <Pressable
          onPress={handlePress}
          onLongPress={handleLongPress}
          delayLongPress={350}
          style={({ pressed }) => [
            styles.gridCard,
            {
              backgroundColor: c.card,
              borderColor: c.border,
              borderRadius: c.radius,
              opacity: pressed ? 0.9 : 1,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            },
          ]}
        >
          <View style={styles.headerRow}>
            <View style={[styles.dot, { backgroundColor: category.colourAccent }]} />
            <View style={styles.badge}>
              <AppText variant="caption" tone="muted">
                {category.entryCount}
              </AppText>
            </View>
          </View>
          <AppText variant="h3" numberOfLines={2} style={styles.gridName}>
            {category.name}
          </AppText>
          {category.description ? (
            <AppText
              variant="caption"
              tone="muted"
              numberOfLines={2}
              style={styles.gridDesc}
            >
              {category.description}
            </AppText>
          ) : null}
          <View style={styles.gridFooter}>
            <AppText variant="caption" tone="muted" style={styles.totalLabel}>
              TOTAL
            </AppText>
            <AmountText amount={category.totalAmount} variant="monoLg" animate />
          </View>
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <Animated.View entering={enter}>
      <Pressable
        onPress={handlePress}
        onLongPress={handleLongPress}
        delayLongPress={350}
        style={({ pressed }) => [
          styles.listRow,
          {
            backgroundColor: c.card,
            borderColor: c.border,
            borderRadius: c.radius,
            opacity: pressed ? 0.92 : 1,
          },
        ]}
      >
        <View style={[styles.dotLg, { backgroundColor: category.colourAccent }]} />
        <View style={styles.listContent}>
          <View style={styles.listTopRow}>
            <AppText variant="h3" numberOfLines={1} style={{ flex: 1 }}>
              {category.name}
            </AppText>
            <AmountText amount={category.totalAmount} variant="monoLg" animate />
          </View>
          <View style={styles.listMetaRow}>
            <AppText
              variant="caption"
              tone="muted"
              numberOfLines={1}
              style={{ flex: 1 }}
            >
              {category.description || pluralize(category.entryCount, "entry", "entries")}
            </AppText>
            <View style={styles.metaRight}>
              <Feather name="file-text" size={12} color={c.mutedForeground} />
              <AppText variant="caption" tone="muted">
                {category.entryCount}
              </AppText>
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  gridSlot: {
    flex: 1,
    minWidth: 0,
  },
  gridCard: {
    flex: 1,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: 158,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  dotLg: { width: 12, height: 12, borderRadius: 6, marginRight: 14 },
  badge: {
    minWidth: 22,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: "transparent",
    alignItems: "center",
  },
  gridName: { marginBottom: 4 },
  gridDesc: { marginBottom: 14 },
  gridFooter: { marginTop: "auto" },
  totalLabel: { marginBottom: 2, fontSize: 10, letterSpacing: 0.6 },

  listRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  listContent: { flex: 1 },
  listTopRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 12,
  },
  listMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    gap: 8,
  },
  metaRight: { flexDirection: "row", alignItems: "center", gap: 4 },
});
