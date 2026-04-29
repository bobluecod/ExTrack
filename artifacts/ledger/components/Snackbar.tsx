import React, { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "./Typography";
import { useColors } from "@/hooks/useColors";

type Props = {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss: () => void;
  visible: boolean;
  duration?: number;
};

export function Snackbar({
  message,
  actionLabel,
  onAction,
  onDismiss,
  visible,
  duration = 5000,
}: Props) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(20);

  useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, { duration: 200, easing: Easing.out(Easing.quad) });
      translateY.value = withTiming(0, { duration: 220, easing: Easing.out(Easing.cubic) });
      const t = setTimeout(() => onDismiss(), duration);
      return () => clearTimeout(t);
    }
    opacity.value = withTiming(0, { duration: 180 });
    translateY.value = withTiming(20, { duration: 180 });
    return undefined;
  }, [visible, duration, onDismiss, opacity, translateY]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  if (!visible) return null;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.container,
        { bottom: insets.bottom + 16 },
        style,
      ]}
    >
      <View
        style={[
          styles.bar,
          {
            backgroundColor: c.snackbar,
            borderRadius: c.radius,
          },
        ]}
      >
        <AppText
          variant="body"
          numberOfLines={2}
          style={{ color: c.snackbarForeground, flex: 1 }}
        >
          {message}
        </AppText>
        {actionLabel && onAction ? (
          <Pressable onPress={onAction} hitSlop={10} style={styles.action}>
            <AppText
              variant="body"
              weight="semibold"
              style={{ color: c.tint }}
            >
              {actionLabel}
            </AppText>
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 16,
    right: 16,
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  action: { paddingHorizontal: 6 },
});
