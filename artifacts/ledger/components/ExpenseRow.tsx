import { Feather } from "@expo/vector-icons";
import React, { useRef } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";
import Animated, {
  Easing,
  FadeInUp,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";

import { AmountText } from "./AmountText";
import { AppText } from "./Typography";
import type { ExpenseWithReceipt } from "@/lib/types";
import { useColors } from "@/hooks/useColors";
import { useSettings } from "@/contexts/SettingsContext";
import { formatDate } from "@/lib/format";
import { haptics } from "@/lib/haptics";

type Props = {
  expense: ExpenseWithReceipt;
  index: number;
  onPress: () => void;
  onDelete: () => void;
};

const ACTION_WIDTH = 88;

function RightAction({
  drag,
  destructive,
}: {
  drag: SharedValue<number>;
  destructive: string;
}) {
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(drag.value, [-ACTION_WIDTH, 0], [0, ACTION_WIDTH]) }],
    opacity: interpolate(drag.value, [-ACTION_WIDTH, -20, 0], [1, 0.6, 0]),
  }));
  return (
    <Animated.View
      style={[
        styles.deleteAction,
        { backgroundColor: destructive, width: ACTION_WIDTH },
        style,
      ]}
    >
      <Feather name="trash-2" size={20} color="#fff" />
    </Animated.View>
  );
}

export function ExpenseRow({ expense, index, onPress, onDelete }: Props) {
  const c = useColors();
  const { dateFormatId } = useSettings();
  const swipeRef = useRef<SwipeableMethods | null>(null);

  return (
    <Animated.View
      entering={FadeInUp.delay(Math.min(index * 30, 200))
        .duration(220)
        .easing(Easing.out(Easing.quad))}
    >
      <ReanimatedSwipeable
        ref={swipeRef}
        friction={2}
        rightThreshold={ACTION_WIDTH * 0.6}
        renderRightActions={(_progress, drag) => (
          <RightAction drag={drag} destructive={c.destructive} />
        )}
        onSwipeableOpen={() => {
          haptics.medium();
          swipeRef.current?.close();
          onDelete();
        }}
      >
        <Pressable
          onPress={() => {
            haptics.light();
            onPress();
          }}
          style={({ pressed }) => [
            styles.row,
            {
              backgroundColor: c.card,
              borderBottomColor: c.border,
              opacity: pressed ? 0.92 : 1,
            },
          ]}
        >
          <View style={styles.left}>
            <View style={styles.titleRow}>
              <AppText variant="h3" numberOfLines={1} style={{ flex: 1 }}>
                {expense.name}
              </AppText>
              {expense.receipt ? (
                <Feather
                  name="paperclip"
                  size={14}
                  color={c.mutedForeground}
                  style={styles.clip}
                />
              ) : null}
            </View>
            <AppText variant="caption" tone="muted" style={styles.date}>
              {formatDate(expense.date, dateFormatId)}
            </AppText>
            {expense.remarks ? (
              <AppText
                variant="caption"
                tone="muted"
                numberOfLines={2}
                style={styles.remarks}
              >
                {expense.remarks}
              </AppText>
            ) : null}
          </View>
          <View style={styles.amountWrap}>
            <AmountText amount={expense.amount} variant="monoLg" />
          </View>
        </Pressable>
      </ReanimatedSwipeable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  left: { flex: 1, paddingRight: 14 },
  titleRow: { flexDirection: "row", alignItems: "center" },
  clip: { marginLeft: 6 },
  date: { marginTop: 2 },
  remarks: { marginTop: 6, fontStyle: "italic" },
  amountWrap: { paddingTop: 2 },
  deleteAction: {
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
  },
});
