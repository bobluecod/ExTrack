import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import { ACCENT_SWATCHES } from "@/lib/palette";
import { AppText } from "./Typography";
import { BottomSheet } from "./BottomSheet";
import { ColorPicker } from "./ColorPicker";
import { useColors } from "@/hooks/useColors";
import { haptics } from "@/lib/haptics";
import { createCategory, updateCategory } from "@/lib/db";
import type { Category } from "@/lib/types";

type Props = {
  visible: boolean;
  onClose: () => void;
  editing?: Category | null;
};

export function CategoryFormSheet({ visible, onClose, editing }: Props) {
  const c = useColors();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [colour, setColour] = useState(
    c.scheme === "dark" ? ACCENT_SWATCHES[1].dark : ACCENT_SWATCHES[1].light,
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setName(editing?.name ?? "");
      setDescription(editing?.description ?? "");
      setColour(
        editing?.colourAccent ??
          (c.scheme === "dark" ? ACCENT_SWATCHES[1].dark : ACCENT_SWATCHES[1].light),
      );
    }
  }, [visible, editing, c.scheme]);

  const trimmedName = name.trim();
  const canSave = trimmedName.length > 0 && !submitting;

  async function handleSave() {
    if (!canSave) return;
    setSubmitting(true);
    try {
      if (editing) {
        await updateCategory(editing.id, {
          name: trimmedName.slice(0, 40),
          description: description.trim().slice(0, 120),
          colourAccent: colour,
        });
      } else {
        await createCategory({
          name: trimmedName.slice(0, 40),
          description: description.trim().slice(0, 120),
          colourAccent: colour,
        });
      }
      haptics.success();
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={styles.header}>
        <AppText variant="h2">
          {editing ? "Edit Category" : "New Category"}
        </AppText>
        <AppText variant="caption" tone="muted" style={{ marginTop: 4 }}>
          {editing
            ? "Update the details for this category."
            : "Group expenses you want to track together."}
        </AppText>
      </View>

      <Field label="Name" hint={`${name.length}/40`}>
        <TextInput
          value={name}
          onChangeText={(t) => setName(t.slice(0, 40))}
          placeholder="e.g. Groceries"
          placeholderTextColor={c.mutedForeground}
          maxLength={40}
          style={[
            styles.input,
            { color: c.foreground, borderBottomColor: c.input },
          ]}
        />
      </Field>

      <Field label="Description" hint={`${description.length}/120`}>
        <TextInput
          value={description}
          onChangeText={(t) => setDescription(t.slice(0, 120))}
          placeholder="Optional — what's tracked here?"
          placeholderTextColor={c.mutedForeground}
          maxLength={120}
          multiline
          style={[
            styles.input,
            styles.multiline,
            { color: c.foreground, borderBottomColor: c.input },
          ]}
        />
      </Field>

      <View style={styles.colourBlock}>
        <AppText variant="label" tone="muted" style={styles.colourLabel}>
          Accent colour
        </AppText>
        <ColorPicker value={colour} onChange={setColour} />
      </View>

      <Pressable
        onPress={handleSave}
        disabled={!canSave}
        style={({ pressed }) => [
          styles.saveBtn,
          {
            backgroundColor: canSave
              ? pressed
                ? c.foreground
                : c.primary
              : c.muted,
          },
        ]}
      >
        <AppText
          weight="semibold"
          style={{
            color: canSave ? c.primaryForeground : c.mutedForeground,
          }}
        >
          {editing ? "Save Changes" : "Create Category"}
        </AppText>
      </Pressable>
    </BottomSheet>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.fieldWrap}>
      <View style={styles.fieldHeader}>
        <AppText variant="label" tone="muted">
          {label}
        </AppText>
        {hint ? (
          <AppText variant="caption" tone="muted">
            {hint}
          </AppText>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: 18 },
  fieldWrap: { marginBottom: 18 },
  fieldHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  input: {
    fontFamily: "DMSans_500Medium",
    fontSize: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  multiline: { minHeight: 60, textAlignVertical: "top" },
  colourBlock: { marginBottom: 24 },
  colourLabel: { marginBottom: 12 },
  saveBtn: {
    marginTop: 4,
    borderRadius: 8,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
  },
});
