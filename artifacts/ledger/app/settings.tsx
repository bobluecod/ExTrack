import { Feather } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { AppText } from "@/components/Typography";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useColors } from "@/hooks/useColors";
import { useData } from "@/contexts/DataContext";
import {
  CURRENCY_OPTIONS,
  DATE_FORMATS,
  THEME_OPTIONS,
  useSettings,
  type CurrencyCode,
  type ThemePref,
} from "@/contexts/SettingsContext";
import type { DateFormatId } from "@/lib/types";
import { exportAllAsCsv } from "@/lib/csv";
import { resetDatabase } from "@/lib/db";
import { haptics } from "@/lib/haptics";

export default function SettingsScreen() {
  const c = useColors();
  const router = useRouter();
  const {
    currency,
    setCurrency,
    dateFormat,
    setDateFormat,
    theme,
    setTheme,
  } = useSettings();
  const { categories } = useData();

  const [pickerOpen, setPickerOpen] = useState<
    null | "currency" | "date" | "theme"
  >(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [exporting, setExporting] = useState(false);

  async function handleExport() {
    if (exporting) return;
    setExporting(true);
    try {
      await exportAllAsCsv(currency.symbol);
      haptics.success();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Could not export.";
      Alert.alert("Export failed", msg);
    } finally {
      setExporting(false);
    }
  }

  async function handleReset() {
    setConfirmReset(false);
    await resetDatabase();
    haptics.medium();
    router.back();
  }

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: c.background }]}
      contentContainerStyle={styles.content}
    >
      <Stack.Screen
        options={{
          title: "Settings",
          headerStyle: { backgroundColor: c.background },
          headerShadowVisible: false,
          headerTintColor: c.foreground,
          headerTitleStyle: {
            fontFamily: "DMSerifDisplay_400Regular",
            fontSize: 20,
          },
          headerLeft: () => (
            <Pressable onPress={() => router.back()} hitSlop={12}>
              <Feather name="chevron-left" size={24} color={c.foreground} />
            </Pressable>
          ),
        }}
      />

      <Section title="Preferences">
        <Row
          icon="dollar-sign"
          label="Currency"
          value={`${currency.code} (${currency.symbol})`}
          onPress={() => setPickerOpen("currency")}
        />
        <Row
          icon="calendar"
          label="Date format"
          value={dateFormat.label}
          onPress={() => setPickerOpen("date")}
        />
        <Row
          icon={theme === "dark" ? "moon" : theme === "light" ? "sun" : "smartphone"}
          label="Theme"
          value={
            theme === "system"
              ? "System default"
              : theme === "dark"
                ? "Dark"
                : "Light"
          }
          onPress={() => setPickerOpen("theme")}
          isLast
        />
      </Section>

      <Section title="Data">
        <Row
          icon="download"
          label={exporting ? "Exporting…" : "Export all data"}
          value="CSV"
          onPress={handleExport}
          disabled={exporting || categories.length === 0}
        />
        <Row
          icon="refresh-cw"
          label="Reset all data"
          value=""
          destructive
          onPress={() => setConfirmReset(true)}
          isLast
        />
      </Section>

      <Section title="About">
        <View
          style={[
            styles.aboutCard,
            { backgroundColor: c.card, borderColor: c.border, borderRadius: c.radius },
          ]}
        >
          <AppText variant="display" style={{ fontSize: 28, lineHeight: 34 }}>
            Ledger
          </AppText>
          <AppText variant="caption" tone="muted" style={{ marginTop: 4 }}>
            v1.0.0 · Offline-first
          </AppText>
          <AppText variant="body" tone="muted" style={{ marginTop: 14 }}>
            Your data lives on your device. Nothing is uploaded — your records,
            receipts, and history stay private.
          </AppText>
        </View>
      </Section>

      {/* Currency picker */}
      <PickerModal
        visible={pickerOpen === "currency"}
        title="Currency"
        onClose={() => setPickerOpen(null)}
      >
        {CURRENCY_OPTIONS.map((opt) => (
          <PickerRow
            key={opt.code}
            label={`${opt.symbol}  ${opt.label}`}
            selected={currency.code === opt.code}
            onPress={() => {
              haptics.light();
              void setCurrency(opt.code as CurrencyCode);
              setPickerOpen(null);
            }}
          />
        ))}
      </PickerModal>

      {/* Date format picker */}
      <PickerModal
        visible={pickerOpen === "date"}
        title="Date format"
        onClose={() => setPickerOpen(null)}
      >
        {DATE_FORMATS.map((opt) => (
          <PickerRow
            key={opt.id}
            label={opt.label}
            sublabel={opt.example}
            selected={dateFormat.id === opt.id}
            onPress={() => {
              haptics.light();
              void setDateFormat(opt.id as DateFormatId);
              setPickerOpen(null);
            }}
          />
        ))}
      </PickerModal>

      {/* Theme picker */}
      <PickerModal
        visible={pickerOpen === "theme"}
        title="Theme"
        onClose={() => setPickerOpen(null)}
      >
        {THEME_OPTIONS.map((opt) => (
          <PickerRow
            key={opt.id}
            label={opt.label}
            selected={theme === opt.id}
            onPress={() => {
              haptics.light();
              void setTheme(opt.id as ThemePref);
              setPickerOpen(null);
            }}
          />
        ))}
      </PickerModal>

      <ConfirmDialog
        visible={confirmReset}
        title="Reset all data?"
        message="This will permanently delete every category, expense, and receipt. This cannot be undone."
        confirmLabel="Reset"
        destructive
        onConfirm={handleReset}
        onCancel={() => setConfirmReset(false)}
      />
    </ScrollView>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <AppText variant="label" tone="muted" style={styles.sectionTitle}>
        {title.toUpperCase()}
      </AppText>
      <View>{children}</View>
    </View>
  );
}

function Row({
  icon,
  label,
  value,
  onPress,
  destructive,
  isLast,
  disabled,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value?: string;
  onPress: () => void;
  destructive?: boolean;
  isLast?: boolean;
  disabled?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: pressed && !disabled ? c.secondary : "transparent",
          borderBottomColor: c.border,
          borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      <Feather
        name={icon}
        size={18}
        color={destructive ? c.destructive : c.mutedForeground}
      />
      <AppText
        variant="body"
        weight="medium"
        style={[
          styles.rowLabel,
          { color: destructive ? c.destructive : c.foreground },
        ]}
      >
        {label}
      </AppText>
      {value ? (
        <AppText variant="body" tone="muted">
          {value}
        </AppText>
      ) : null}
      <Feather
        name="chevron-right"
        size={18}
        color={c.mutedForeground}
        style={{ marginLeft: 6 }}
      />
    </Pressable>
  );
}

function PickerModal({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const c = useColors();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable
        style={[styles.modalOverlay, { backgroundColor: c.overlay }]}
        onPress={onClose}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[
            styles.modalBox,
            {
              backgroundColor: c.card,
              borderColor: c.border,
              borderRadius: c.radius + 4,
            },
          ]}
        >
          <AppText variant="h3" style={{ marginBottom: 14 }}>
            {title}
          </AppText>
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function PickerRow({
  label,
  sublabel,
  selected,
  onPress,
}: {
  label: string;
  sublabel?: string;
  selected: boolean;
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.pickerRow,
        {
          backgroundColor: pressed ? c.secondary : "transparent",
        },
      ]}
    >
      <View style={{ flex: 1 }}>
        <AppText weight={selected ? "semibold" : "regular"}>{label}</AppText>
        {sublabel ? (
          <AppText variant="caption" tone="muted" style={{ marginTop: 2 }}>
            {sublabel}
          </AppText>
        ) : null}
      </View>
      {selected ? (
        <Feather name="check" size={18} color={c.primary} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  section: { marginBottom: 28 },
  sectionTitle: { marginBottom: 10, letterSpacing: 0.6, paddingHorizontal: 4 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 4,
  },
  rowLabel: { flex: 1, marginLeft: 14 },
  aboutCard: {
    padding: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  modalOverlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  modalBox: {
    width: "100%",
    maxWidth: 380,
    padding: 20,
    borderWidth: StyleSheet.hairlineWidth,
    maxHeight: "80%",
  },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
});
