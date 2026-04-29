import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "./Typography";
import { BottomSheet } from "./BottomSheet";
import { useColors } from "@/hooks/useColors";
import type { Category } from "@/lib/types";

type Props = {
  visible: boolean;
  category: Category | null;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export function CategoryActionSheet({
  visible,
  category,
  onClose,
  onEdit,
  onDelete,
}: Props) {
  const c = useColors();
  return (
    <BottomSheet visible={visible} onClose={onClose} maxHeightFraction={0.45}>
      <View style={styles.header}>
        <View
          style={[
            styles.dot,
            { backgroundColor: category?.colourAccent ?? c.muted },
          ]}
        />
        <View style={{ flex: 1 }}>
          <AppText variant="h3" numberOfLines={1}>
            {category?.name ?? ""}
          </AppText>
          {category?.description ? (
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              {category.description}
            </AppText>
          ) : null}
        </View>
      </View>

      <Pressable
        onPress={onEdit}
        style={({ pressed }) => [
          styles.row,
          {
            backgroundColor: pressed ? c.secondary : "transparent",
            borderBottomColor: c.border,
          },
        ]}
      >
        <Feather name="edit-2" size={18} color={c.foreground} />
        <AppText variant="body" weight="medium" style={styles.label}>
          Edit category
        </AppText>
      </Pressable>

      <Pressable
        onPress={onDelete}
        style={({ pressed }) => [
          styles.row,
          {
            backgroundColor: pressed ? c.secondary : "transparent",
            borderBottomWidth: 0,
          },
        ]}
      >
        <Feather name="trash-2" size={18} color={c.destructive} />
        <AppText
          variant="body"
          weight="medium"
          style={[styles.label, { color: c.destructive }]}
        >
          Delete category
        </AppText>
      </Pressable>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingBottom: 16,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginRight: 14,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  label: { marginLeft: 14 },
});
