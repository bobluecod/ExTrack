import React from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";

import { AppText } from "./Typography";
import { useColors } from "@/hooks/useColors";
import { haptics } from "@/lib/haptics";

type Props = {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive,
  onConfirm,
  onCancel,
}: Props) {
  const c = useColors();
  if (!visible) return null;

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent>
      <View style={[styles.overlay, { backgroundColor: c.overlay }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onCancel}
          accessibilityLabel="Dismiss"
        />
        <View
          style={[
            styles.box,
            {
              backgroundColor: c.card,
              borderRadius: c.radius + 4,
              borderColor: c.border,
            },
          ]}
        >
          <AppText variant="h2" style={styles.title}>
            {title}
          </AppText>
          {message ? (
            <AppText variant="body" tone="muted" style={styles.msg}>
              {message}
            </AppText>
          ) : null}
          <View style={styles.row}>
            <Pressable
              onPress={onCancel}
              style={({ pressed }) => [
                styles.btn,
                {
                  backgroundColor: pressed ? c.muted : c.secondary,
                },
              ]}
            >
              <AppText weight="semibold">{cancelLabel}</AppText>
            </Pressable>
            <Pressable
              onPress={() => {
                if (destructive) haptics.medium();
                else haptics.light();
                onConfirm();
              }}
              style={({ pressed }) => [
                styles.btn,
                {
                  backgroundColor: destructive
                    ? pressed
                      ? "#9C2A2A"
                      : c.destructive
                    : pressed
                    ? c.foreground
                    : c.primary,
                },
              ]}
            >
              <AppText
                weight="semibold"
                style={{
                  color: destructive ? c.destructiveForeground : c.primaryForeground,
                }}
              >
                {confirmLabel}
              </AppText>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  box: {
    width: "100%",
    maxWidth: 380,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 22,
  },
  title: { marginBottom: 8 },
  msg: { marginBottom: 20 },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  btn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
});
