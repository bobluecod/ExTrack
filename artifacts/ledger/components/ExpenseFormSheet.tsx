import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import DateTimePicker, {
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";

import { AppText } from "./Typography";
import { BottomSheet } from "./BottomSheet";
import { ConfirmDialog } from "./ConfirmDialog";
import { useColors } from "@/hooks/useColors";
import { useSettings } from "@/contexts/SettingsContext";
import { haptics } from "@/lib/haptics";
import {
  copyReceiptToInternal,
  createExpense,
  deleteExpense,
  updateExpense,
} from "@/lib/db";
import {
  formatAmountInputValue,
  formatDateOnly,
  parseAmount,
} from "@/lib/format";
import type { ExpenseWithReceipt } from "@/lib/types";

type ReceiptState =
  | { kind: "none" }
  | { kind: "existing"; uri: string }
  | { kind: "pending"; uri: string }; // copied to internal storage already

type Props = {
  visible: boolean;
  onClose: () => void;
  categoryId: number;
  editing?: ExpenseWithReceipt | null;
  prefill?: {
    name?: string;
    amount?: string;
    remarks?: string | null;
  } | null;
};

export function ExpenseFormSheet({
  visible,
  onClose,
  categoryId,
  editing,
  prefill,
}: Props) {
  const c = useColors();
  const { currencySymbol } = useSettings();

  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState<Date>(new Date());
  const [remarks, setRemarks] = useState("");
  const [receipt, setReceipt] = useState<ReceiptState>({ kind: "none" });
  const [showDate, setShowDate] = useState(false);
  const [showReceiptSrc, setShowReceiptSrc] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!visible) return;
    if (editing) {
      setName(editing.name);
      setAmount(editing.amount.toFixed(2));
      setDate(new Date(editing.date));
      setRemarks(editing.remarks ?? "");
      setReceipt(
        editing.receipt
          ? { kind: "existing", uri: editing.receipt.filePath }
          : { kind: "none" },
      );
    } else {
      setName(prefill?.name ?? "");
      setAmount(prefill?.amount ?? "");
      setDate(new Date());
      setRemarks(prefill?.remarks ?? "");
      setReceipt({ kind: "none" });
    }
  }, [visible, editing, prefill]);

  const trimmedName = name.trim();
  const numericAmount = parseAmount(amount);
  const canSave =
    trimmedName.length > 0 && numericAmount > 0 && !submitting;

  async function handleAttachFromCamera() {
    setShowReceiptSrc(false);
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        "Camera permission needed",
        "Allow camera access to capture receipts.",
      );
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      quality: 0.85,
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
    });
    if (res.canceled) return;
    const asset = res.assets[0];
    try {
      const localPath = await copyReceiptToInternal(asset.uri);
      setReceipt({ kind: "pending", uri: localPath });
    } catch {
      Alert.alert("Could not save receipt", "Please try again.");
    }
  }

  async function handleAttachFromGallery() {
    setShowReceiptSrc(false);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        "Photo access needed",
        "Allow photo library access to attach receipts.",
      );
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      quality: 0.85,
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
    });
    if (res.canceled) return;
    const asset = res.assets[0];
    try {
      const localPath = await copyReceiptToInternal(asset.uri);
      setReceipt({ kind: "pending", uri: localPath });
    } catch {
      Alert.alert("Could not save receipt", "Please try again.");
    }
  }

  function clearReceipt() {
    setReceipt({ kind: "none" });
  }

  async function handleSave() {
    if (!canSave) return;
    setSubmitting(true);
    try {
      if (editing) {
        const removeReceipt =
          editing.receipt && receipt.kind === "none";
        const newReceipt =
          receipt.kind === "pending" ? receipt.uri : null;
        await updateExpense({
          id: editing.id,
          categoryId: editing.categoryId,
          name: trimmedName.slice(0, 80),
          amount: numericAmount,
          date: date.getTime(),
          remarks: remarks.trim() ? remarks.trim().slice(0, 200) : null,
          receiptUri: newReceipt,
          removeReceipt: !!removeReceipt,
        });
      } else {
        await createExpense({
          categoryId,
          name: trimmedName.slice(0, 80),
          amount: numericAmount,
          date: date.getTime(),
          remarks: remarks.trim() ? remarks.trim().slice(0, 200) : null,
          receiptUri: receipt.kind === "pending" ? receipt.uri : null,
        });
      }
      haptics.success();
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!editing) return;
    setConfirmDelete(false);
    setSubmitting(true);
    try {
      await deleteExpense(editing.id);
      haptics.medium();
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  function onDateChange(_: DateTimePickerEvent, selected?: Date) {
    if (Platform.OS === "android") setShowDate(false);
    if (selected) setDate(selected);
  }

  return (
    <>
      <BottomSheet visible={visible} onClose={onClose} maxHeightFraction={0.92}>
        <View style={styles.header}>
          <AppText variant="h2">
            {editing ? "Edit Expense" : "Add Expense"}
          </AppText>
        </View>

        <Field label="Name" hint={`${name.length}/80`}>
          <TextInput
            value={name}
            onChangeText={(t) => setName(t.slice(0, 80))}
            placeholder="What was it for?"
            placeholderTextColor={c.mutedForeground}
            maxLength={80}
            style={[
              styles.input,
              { color: c.foreground, borderBottomColor: c.input },
            ]}
          />
        </Field>

        <Field label={`Amount (${currencySymbol})`}>
          <TextInput
            value={amount}
            onChangeText={(t) => setAmount(formatAmountInputValue(t))}
            placeholder="0.00"
            placeholderTextColor={c.mutedForeground}
            keyboardType="decimal-pad"
            style={[
              styles.input,
              styles.monoInput,
              { color: c.foreground, borderBottomColor: c.input },
            ]}
          />
        </Field>

        <Field label="Date">
          <Pressable
            onPress={() => setShowDate(true)}
            style={[styles.dateBtn, { borderBottomColor: c.input }]}
          >
            <AppText variant="body" weight="medium">
              {formatDateOnly(date.getTime())}
            </AppText>
            <Feather name="calendar" size={16} color={c.mutedForeground} />
          </Pressable>
        </Field>

        <Field label="Remarks" hint={`${remarks.length}/200`}>
          <TextInput
            value={remarks}
            onChangeText={(t) => setRemarks(t.slice(0, 200))}
            placeholder="Notes, context, or tags…"
            placeholderTextColor={c.mutedForeground}
            multiline
            maxLength={200}
            style={[
              styles.input,
              styles.multiline,
              { color: c.foreground, borderBottomColor: c.input },
            ]}
          />
        </Field>

        <Field label="Receipt">
          {receipt.kind === "none" ? (
            <Pressable
              onPress={() => setShowReceiptSrc(true)}
              style={[
                styles.attachBtn,
                { borderColor: c.input, backgroundColor: c.secondary },
              ]}
            >
              <Feather name="paperclip" size={16} color={c.foreground} />
              <AppText variant="body" weight="medium" style={{ marginLeft: 8 }}>
                Attach receipt
              </AppText>
            </Pressable>
          ) : (
            <View style={styles.receiptPreviewWrap}>
              <Image
                source={{ uri: receipt.uri }}
                style={[styles.receiptThumb, { borderColor: c.border }]}
              />
              <Pressable
                onPress={clearReceipt}
                style={[styles.removeChip, { backgroundColor: c.foreground }]}
                accessibilityLabel="Remove receipt"
              >
                <Feather name="x" size={14} color={c.background} />
              </Pressable>
            </View>
          )}
        </Field>

        <View style={styles.actions}>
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
              {editing ? "Save Changes" : "Add Expense"}
            </AppText>
          </Pressable>

          {editing ? (
            <Pressable
              onPress={() => setConfirmDelete(true)}
              style={styles.deleteLink}
            >
              <AppText
                variant="body"
                weight="medium"
                style={{ color: c.destructive }}
              >
                Delete this expense
              </AppText>
            </Pressable>
          ) : null}
        </View>

        {showDate ? (
          <DateTimePicker
            value={date}
            mode="date"
            display={Platform.OS === "ios" ? "inline" : "default"}
            onChange={onDateChange}
            maximumDate={new Date()}
          />
        ) : null}
      </BottomSheet>

      <Modal
        visible={showReceiptSrc}
        transparent
        animationType="fade"
        onRequestClose={() => setShowReceiptSrc(false)}
        statusBarTranslucent
      >
        <View style={[styles.menuOverlay, { backgroundColor: c.overlay }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowReceiptSrc(false)}
          />
          <View
            style={[
              styles.menuBox,
              {
                backgroundColor: c.card,
                borderRadius: c.radius + 4,
                borderColor: c.border,
              },
            ]}
          >
            <AppText variant="h3" style={{ marginBottom: 4 }}>
              Attach a receipt
            </AppText>
            <AppText variant="caption" tone="muted" style={{ marginBottom: 18 }}>
              Saved privately inside the app — not your gallery.
            </AppText>
            <Pressable
              onPress={handleAttachFromCamera}
              style={({ pressed }) => [
                styles.menuItem,
                { backgroundColor: pressed ? c.secondary : "transparent" },
              ]}
            >
              <Feather name="camera" size={18} color={c.foreground} />
              <AppText variant="body" weight="medium" style={{ marginLeft: 12 }}>
                Take Photo
              </AppText>
            </Pressable>
            <Pressable
              onPress={handleAttachFromGallery}
              style={({ pressed }) => [
                styles.menuItem,
                { backgroundColor: pressed ? c.secondary : "transparent" },
              ]}
            >
              <Feather name="image" size={18} color={c.foreground} />
              <AppText variant="body" weight="medium" style={{ marginLeft: 12 }}>
                Choose from Gallery
              </AppText>
            </Pressable>
          </View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={confirmDelete}
        title="Delete this expense?"
        message="This will also remove its attached receipt."
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </>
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
  header: { marginBottom: 16 },
  fieldWrap: { marginBottom: 16 },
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
  monoInput: { fontFamily: "JetBrainsMono_500Medium", fontSize: 18 },
  multiline: { minHeight: 56, textAlignVertical: "top" },
  dateBtn: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  attachBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  receiptPreviewWrap: {
    width: 96,
    height: 96,
    marginTop: 4,
  },
  receiptThumb: {
    width: 96,
    height: 96,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  removeChip: {
    position: "absolute",
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  actions: { marginTop: 8 },
  saveBtn: {
    height: 52,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteLink: {
    marginTop: 14,
    alignItems: "center",
    paddingVertical: 10,
  },
  menuOverlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  menuBox: {
    width: "100%",
    maxWidth: 360,
    padding: 22,
    borderWidth: StyleSheet.hairlineWidth,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
});
