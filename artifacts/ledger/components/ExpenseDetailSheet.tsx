import { Feather } from "@expo/vector-icons";
import React from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";

import { AmountText } from "./AmountText";
import { AppText } from "./Typography";
import { BottomSheet } from "./BottomSheet";
import { useColors } from "@/hooks/useColors";
import { useSettings } from "@/contexts/SettingsContext";
import { formatDate } from "@/lib/format";
import { haptics } from "@/lib/haptics";
import type { ExpenseWithReceipt } from "@/lib/types";

type Props = {
  visible: boolean;
  expense: ExpenseWithReceipt | null;
  onClose: () => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onOpenReceipt: () => void;
};

export function ExpenseDetailSheet({
  visible,
  expense,
  onClose,
  onEdit,
  onDuplicate,
  onDelete,
  onOpenReceipt,
}: Props) {
  const c = useColors();
  const { dateFormatId } = useSettings();

  if (!expense) {
    return <BottomSheet visible={visible} onClose={onClose}><View /></BottomSheet>;
  }

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <AppText variant="h2" numberOfLines={2}>
            {expense.name}
          </AppText>
          <AppText variant="caption" tone="muted" style={{ marginTop: 4 }}>
            {formatDate(expense.date, dateFormatId)}
          </AppText>
        </View>
        <AmountText amount={expense.amount} variant="monoXl" />
      </View>

      {expense.remarks ? (
        <View style={[styles.remarksBox, { backgroundColor: c.secondary }]}>
          <AppText variant="body" style={{ fontStyle: "italic" }}>
            {expense.remarks}
          </AppText>
        </View>
      ) : null}

      {expense.receipt ? (
        <Pressable
          onPress={() => {
            haptics.light();
            onOpenReceipt();
          }}
          style={[styles.receiptCard, { borderColor: c.border }]}
        >
          <Image
            source={{ uri: expense.receipt.filePath }}
            style={styles.receiptImage}
          />
          <View style={[styles.receiptOverlay, { backgroundColor: c.overlay }]}>
            <Feather name="maximize-2" size={16} color="#fff" />
            <AppText
              variant="caption"
              style={{ color: "#fff", marginLeft: 6 }}
              weight="semibold"
            >
              View receipt
            </AppText>
          </View>
        </Pressable>
      ) : null}

      <View style={styles.actions}>
        <ActionRow
          icon="edit-2"
          label="Edit"
          onPress={() => {
            haptics.light();
            onEdit();
          }}
          color={c.foreground}
          mutedColor={c.mutedForeground}
        />
        <ActionRow
          icon="copy"
          label="Duplicate"
          onPress={() => {
            haptics.light();
            onDuplicate();
          }}
          color={c.foreground}
          mutedColor={c.mutedForeground}
        />
        <ActionRow
          icon="trash-2"
          label="Delete"
          destructive
          onPress={() => {
            haptics.medium();
            onDelete();
          }}
          color={c.destructive}
          mutedColor={c.destructive}
        />
      </View>
    </BottomSheet>
  );
}

function ActionRow({
  icon,
  label,
  onPress,
  destructive,
  color,
  mutedColor,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  destructive?: boolean;
  color: string;
  mutedColor: string;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionRow,
        {
          backgroundColor: pressed ? c.secondary : "transparent",
          borderBottomColor: c.border,
        },
      ]}
    >
      <Feather name={icon} size={18} color={destructive ? color : mutedColor} />
      <AppText variant="body" weight="medium" style={{ color, marginLeft: 14 }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 16,
  },
  remarksBox: {
    padding: 14,
    borderRadius: 8,
    marginBottom: 16,
  },
  receiptCard: {
    height: 180,
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  receiptImage: { width: "100%", height: "100%" },
  receiptOverlay: {
    position: "absolute",
    bottom: 10,
    right: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
  },
  actions: { marginTop: 4 },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
