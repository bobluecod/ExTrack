import { Feather } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AmountText } from "@/components/AmountText";
import { AppText } from "@/components/Typography";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";
import { ExpenseDetailSheet } from "@/components/ExpenseDetailSheet";
import { ExpenseFormSheet } from "@/components/ExpenseFormSheet";
import { ExpenseRow } from "@/components/ExpenseRow";
import { Snackbar } from "@/components/Snackbar";
import { useColors } from "@/hooks/useColors";
import { useSettings } from "@/contexts/SettingsContext";
import {
  deleteCategory,
  deleteExpense,
  getCategory,
  listExpensesWithReceipts,
  subscribe,
} from "@/lib/db";
import { exportCategoryAsCsv } from "@/lib/csv";
import { haptics } from "@/lib/haptics";
import { pluralize } from "@/lib/format";
import type { Category, ExpenseWithReceipt, SortMode } from "@/lib/types";

export default function CategoryDetailScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const categoryId = Number(id);
  const { currencySymbol, sortMode, setSortMode } = useSettings();

  const [category, setCategory] = useState<Category | null>(null);
  const [expenses, setExpenses] = useState<ExpenseWithReceipt[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [showSort, setShowSort] = useState(false);
  const [showOverflow, setShowOverflow] = useState(false);

  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<ExpenseWithReceipt | null>(null);
  const [duplicating, setDuplicating] = useState<ExpenseWithReceipt | null>(
    null,
  );
  const [detail, setDetail] = useState<ExpenseWithReceipt | null>(null);
  const [confirmDeleteCategory, setConfirmDeleteCategory] = useState(false);

  const [snack, setSnack] = useState<{
    message: string;
    expense: ExpenseWithReceipt;
  } | null>(null);
  const pendingDeleteRef = useRef<ExpenseWithReceipt | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refresh = useCallback(async () => {
    const cat = await getCategory(categoryId);
    if (!cat) {
      router.back();
      return;
    }
    const list = await listExpensesWithReceipts(categoryId);
    setCategory(cat);
    setExpenses(list);
    setLoaded(true);
  }, [categoryId, router]);

  useEffect(() => {
    void refresh();
    const unsub = subscribe(() => {
      void refresh();
    });
    return unsub;
  }, [refresh]);

  const total = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses],
  );

  const filtered = useMemo(() => {
    let list = expenses;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          (e.remarks?.toLowerCase().includes(q) ?? false),
      );
    }
    const sorted = [...list];
    switch (sortMode) {
      case "amount_desc":
        sorted.sort((a, b) => b.amount - a.amount);
        break;
      case "amount_asc":
        sorted.sort((a, b) => a.amount - b.amount);
        break;
      case "name":
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "date":
      default:
        sorted.sort((a, b) => b.date - a.date);
    }
    return sorted;
  }, [expenses, search, sortMode]);

  const isWeb = Platform.OS === "web";
  const bottomPad = (isWeb ? 34 : insets.bottom) + 96;

  function softDelete(expense: ExpenseWithReceipt) {
    setExpenses((prev) => prev.filter((e) => e.id !== expense.id));
    pendingDeleteRef.current = expense;
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setSnack({ message: "Expense deleted", expense });
    undoTimerRef.current = setTimeout(() => {
      void commitPendingDelete();
    }, 5200);
  }

  async function commitPendingDelete() {
    const pending = pendingDeleteRef.current;
    pendingDeleteRef.current = null;
    if (pending) {
      try {
        await deleteExpense(pending.id);
      } catch {
        void refresh();
      }
    }
    setSnack(null);
  }

  function undoPendingDelete() {
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    pendingDeleteRef.current = null;
    setSnack(null);
    void refresh();
  }

  return (
    <View style={[styles.root, { backgroundColor: c.background }]}>
      <Stack.Screen
        options={{
          title: "",
          headerShown: true,
          headerStyle: { backgroundColor: c.background },
          headerShadowVisible: false,
          headerTintColor: c.foreground,
          headerLeft: () => (
            <Pressable
              onPress={() => router.back()}
              hitSlop={12}
              style={({ pressed }) => [
                styles.headerIcon,
                { backgroundColor: pressed ? c.secondary : "transparent" },
              ]}
            >
              <Feather name="chevron-left" size={22} color={c.foreground} />
            </Pressable>
          ),
          headerRight: () => (
            <View style={{ flexDirection: "row" }}>
              <Pressable
                onPress={() => setSearchOpen((v) => !v)}
                hitSlop={12}
                style={({ pressed }) => [
                  styles.headerIcon,
                  { backgroundColor: pressed ? c.secondary : "transparent" },
                ]}
              >
                <Feather
                  name={searchOpen ? "x" : "search"}
                  size={20}
                  color={c.foreground}
                />
              </Pressable>
              <Pressable
                onPress={() => setShowSort(true)}
                hitSlop={12}
                style={({ pressed }) => [
                  styles.headerIcon,
                  { backgroundColor: pressed ? c.secondary : "transparent" },
                ]}
              >
                <Feather name="sliders" size={20} color={c.foreground} />
              </Pressable>
              <Pressable
                onPress={() => setShowOverflow(true)}
                hitSlop={12}
                style={({ pressed }) => [
                  styles.headerIcon,
                  { backgroundColor: pressed ? c.secondary : "transparent" },
                ]}
              >
                <Feather name="more-vertical" size={20} color={c.foreground} />
              </Pressable>
            </View>
          ),
        }}
      />

      <View style={styles.headerBlock}>
        {category ? (
          <View
            style={[styles.dot, { backgroundColor: category.colourAccent }]}
          />
        ) : null}
        <AppText variant="h1" numberOfLines={2}>
          {category?.name ?? ""}
        </AppText>
        {category?.description ? (
          <AppText variant="body" tone="muted" style={styles.headerDesc}>
            {category.description}
          </AppText>
        ) : null}
        <View style={styles.totalRow}>
          <View>
            <AppText variant="label" tone="muted">
              Total
            </AppText>
            <AmountText
              amount={total}
              variant="monoXl"
              animate
              style={{ marginTop: 4 }}
            />
          </View>
          <View style={styles.entryBadge}>
            <Feather name="file-text" size={12} color={c.mutedForeground} />
            <AppText variant="caption" tone="muted">
              {pluralize(expenses.length, "entry", "entries")}
            </AppText>
          </View>
        </View>
      </View>

      {searchOpen ? (
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: c.card,
              borderColor: c.border,
              borderRadius: c.radius,
            },
          ]}
        >
          <Feather name="search" size={16} color={c.mutedForeground} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search by name or remarks…"
            placeholderTextColor={c.mutedForeground}
            autoFocus
            style={[styles.searchInput, { color: c.foreground }]}
          />
          {search ? (
            <Pressable onPress={() => setSearch("")} hitSlop={10}>
              <Feather name="x-circle" size={16} color={c.mutedForeground} />
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {!loaded ? (
        <View style={{ flex: 1 }} />
      ) : filtered.length === 0 ? (
        <EmptyState
          showIllustration={expenses.length === 0}
          title={
            expenses.length === 0
              ? "No expenses recorded."
              : "No matches found."
          }
          subtitle={
            expenses.length === 0
              ? "Tap 'Add Expense' to start."
              : "Try a different search."
          }
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(e) => String(e.id)}
          renderItem={({ item, index }) => (
            <ExpenseRow
              expense={item}
              index={index}
              onPress={() => setDetail(item)}
              onDelete={() => softDelete(item)}
            />
          )}
          contentContainerStyle={{ paddingBottom: bottomPad }}
        />
      )}

      <View
        style={[
          styles.addBarWrap,
          { bottom: (isWeb ? 34 : insets.bottom) + 16 },
        ]}
      >
        <Pressable
          onPress={() => {
            haptics.medium();
            setShowAdd(true);
          }}
          style={({ pressed }) => [
            styles.addBar,
            {
              backgroundColor: pressed ? c.foreground : c.primary,
              borderRadius: 12,
            },
          ]}
        >
          <Feather name="plus" size={18} color={c.primaryForeground} />
          <AppText
            weight="semibold"
            style={{ color: c.primaryForeground, marginLeft: 8 }}
          >
            Add Expense
          </AppText>
        </Pressable>
      </View>

      <ExpenseFormSheet
        visible={showAdd || !!editing || !!duplicating}
        onClose={() => {
          setShowAdd(false);
          setEditing(null);
          setDuplicating(null);
        }}
        categoryId={categoryId}
        editing={editing}
        prefill={
          duplicating
            ? {
                name: duplicating.name,
                amount: duplicating.amount.toFixed(2),
                remarks: duplicating.remarks,
              }
            : null
        }
      />

      <ExpenseDetailSheet
        visible={!!detail}
        expense={detail}
        onClose={() => setDetail(null)}
        onEdit={() => {
          const target = detail;
          setDetail(null);
          setTimeout(() => setEditing(target), 200);
        }}
        onDuplicate={() => {
          const target = detail;
          setDetail(null);
          setTimeout(() => setDuplicating(target), 200);
        }}
        onDelete={() => {
          const target = detail;
          setDetail(null);
          if (target) softDelete(target);
        }}
        onOpenReceipt={() => {
          if (detail?.receipt) {
            router.push({
              pathname: "/receipt-viewer",
              params: { uri: detail.receipt.filePath },
            });
          }
        }}
      />

      {/* Sort menu */}
      <Modal
        visible={showSort}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSort(false)}
        statusBarTranslucent
      >
        <Pressable
          style={[styles.menuOverlay, { backgroundColor: c.overlay }]}
          onPress={() => setShowSort(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.menuBox,
              {
                backgroundColor: c.card,
                borderColor: c.border,
                borderRadius: c.radius + 4,
              },
            ]}
          >
            <AppText variant="h3" style={{ marginBottom: 12 }}>
              Sort by
            </AppText>
            {(
              [
                ["date", "Date (newest first)"],
                ["amount_desc", "Amount (high → low)"],
                ["amount_asc", "Amount (low → high)"],
                ["name", "Name (A → Z)"],
              ] as [SortMode, string][]
            ).map(([id, label]) => {
              const active = sortMode === id;
              return (
                <Pressable
                  key={id}
                  onPress={() => {
                    haptics.light();
                    void setSortMode(id);
                    setShowSort(false);
                  }}
                  style={({ pressed }) => [
                    styles.menuItem,
                    {
                      backgroundColor: pressed ? c.secondary : "transparent",
                    },
                  ]}
                >
                  <AppText weight={active ? "semibold" : "regular"}>
                    {label}
                  </AppText>
                  {active ? (
                    <Feather name="check" size={16} color={c.primary} />
                  ) : null}
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Overflow menu */}
      <Modal
        visible={showOverflow}
        transparent
        animationType="fade"
        onRequestClose={() => setShowOverflow(false)}
        statusBarTranslucent
      >
        <Pressable
          style={[styles.menuOverlay, { backgroundColor: c.overlay }]}
          onPress={() => setShowOverflow(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.menuBox,
              {
                backgroundColor: c.card,
                borderColor: c.border,
                borderRadius: c.radius + 4,
              },
            ]}
          >
            <AppText variant="h3" style={{ marginBottom: 12 }}>
              {category?.name ?? ""}
            </AppText>
            <Pressable
              onPress={async () => {
                setShowOverflow(false);
                if (category) {
                  try {
                    await exportCategoryAsCsv(
                      category.id,
                      category.name,
                      currencySymbol,
                    );
                    haptics.success();
                  } catch {
                    /* ignore */
                  }
                }
              }}
              style={({ pressed }) => [
                styles.menuItem,
                { backgroundColor: pressed ? c.secondary : "transparent" },
              ]}
            >
              <Feather name="download" size={16} color={c.foreground} />
              <AppText style={{ marginLeft: 12 }}>Export as CSV</AppText>
            </Pressable>
            <Pressable
              onPress={() => {
                setShowOverflow(false);
                setTimeout(() => setConfirmDeleteCategory(true), 150);
              }}
              style={({ pressed }) => [
                styles.menuItem,
                { backgroundColor: pressed ? c.secondary : "transparent" },
              ]}
            >
              <Feather name="trash-2" size={16} color={c.destructive} />
              <AppText style={{ marginLeft: 12, color: c.destructive }}>
                Delete category
              </AppText>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      <ConfirmDialog
        visible={confirmDeleteCategory}
        title={`Delete "${category?.name ?? ""}"?`}
        message="This will permanently delete all expenses and receipts in this category."
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (!category) return;
          await deleteCategory(category.id);
          setConfirmDeleteCategory(false);
          router.back();
        }}
        onCancel={() => setConfirmDeleteCategory(false)}
      />

      <Snackbar
        visible={!!snack}
        message={snack?.message ?? ""}
        actionLabel="UNDO"
        onAction={undoPendingDelete}
        onDismiss={() => {
          if (snack) void commitPendingDelete();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 2,
  },
  headerBlock: {
    paddingHorizontal: 22,
    paddingTop: 4,
    paddingBottom: 18,
  },
  dot: { width: 10, height: 10, borderRadius: 5, marginBottom: 12 },
  headerDesc: { marginTop: 6 },
  totalRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginTop: 18,
  },
  entryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingBottom: 6,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 18,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  searchInput: {
    flex: 1,
    fontFamily: "DMSans_400Regular",
    fontSize: 15,
    paddingVertical: 0,
  },
  addBarWrap: {
    position: "absolute",
    left: 18,
    right: 18,
  },
  addBar: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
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
    padding: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  menuItem: {
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
