import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/Typography";
import { CategoryActionSheet } from "@/components/CategoryActionSheet";
import { CategoryCard } from "@/components/CategoryCard";
import { CategoryFormSheet } from "@/components/CategoryFormSheet";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";
import { SummaryBanner } from "@/components/SummaryBanner";
import { useColors } from "@/hooks/useColors";
import { useData } from "@/contexts/DataContext";
import { useSettings } from "@/contexts/SettingsContext";
import { deleteCategory } from "@/lib/db";
import { haptics } from "@/lib/haptics";
import type { Category, CategoryWithStats } from "@/lib/types";

export default function HomeScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { categories, totalAcrossAll, totalEntries, ready, refresh } = useData();
  const { viewMode, setViewMode, onboardingComplete, loaded } = useSettings();

  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [actionTarget, setActionTarget] = useState<Category | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Category | null>(null);

  useEffect(() => {
    if (loaded && !onboardingComplete) {
      router.replace("/onboarding");
    }
  }, [loaded, onboardingComplete, router]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? Math.max(insets.top, 67) : insets.top;
  const bottomPad = (isWeb ? 34 : insets.bottom) + 96;

  const data = useMemo(
    () => (viewMode === "grid" ? chunkPairs(categories) : categories),
    [categories, viewMode],
  );

  return (
    <View style={[styles.root, { backgroundColor: c.background }]}>
      <View style={[styles.headerBar, { paddingTop: topPad + 8 }]}>
        <View>
          <AppText variant="display" style={{ fontSize: 32, lineHeight: 40 }}>
            Ledger
          </AppText>
          <AppText variant="caption" tone="muted" style={{ marginTop: 2 }}>
            Track every spend, line by line.
          </AppText>
        </View>
        <Pressable
          onPress={() => {
            haptics.light();
            router.push("/settings");
          }}
          hitSlop={12}
          accessibilityLabel="Settings"
          style={({ pressed }) => [
            styles.iconBtn,
            {
              backgroundColor: pressed ? c.secondary : "transparent",
              borderColor: c.border,
            },
          ]}
        >
          <Feather name="settings" size={18} color={c.foreground} />
        </Pressable>
      </View>

      {!ready ? (
        <View style={{ flex: 1 }} />
      ) : categories.length === 0 ? (
        <View style={{ flex: 1, paddingHorizontal: 18 }}>
          <SummaryBanner total={totalAcrossAll} entryCount={totalEntries} />
          <EmptyState
            showIllustration
            title="No categories yet."
            subtitle="Tap + to create one and start tracking."
          />
        </View>
      ) : viewMode === "grid" ? (
        <FlatList
          data={data as CategoryWithStats[][]}
          keyExtractor={(pair, idx) => `pair-${idx}-${pair[0].id}`}
          renderItem={({ item: pair, index: rowIdx }) => (
            <View style={styles.gridRow}>
              {pair.map((cat, colIdx) => (
                <CategoryCard
                  key={cat.id}
                  category={cat}
                  index={rowIdx * 2 + colIdx}
                  mode="grid"
                  onPress={() =>
                    router.push({
                      pathname: "/category/[id]",
                      params: { id: String(cat.id) },
                    })
                  }
                  onLongPress={() => setActionTarget(cat)}
                />
              ))}
              {pair.length === 1 ? <View style={styles.gridSpacer} /> : null}
            </View>
          )}
          ListHeaderComponent={
            <View style={{ paddingHorizontal: 18, paddingBottom: 14 }}>
              <SummaryBanner total={totalAcrossAll} entryCount={totalEntries} />
              <View style={styles.sectionRow}>
                <AppText variant="label" tone="muted">
                  Categories
                </AppText>
                <AppText variant="caption" tone="muted">
                  {categories.length} total
                </AppText>
              </View>
            </View>
          }
          contentContainerStyle={{
            paddingHorizontal: 18,
            paddingBottom: bottomPad,
          }}
        />
      ) : (
        <FlatList
          data={categories}
          keyExtractor={(cat) => String(cat.id)}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          renderItem={({ item, index }) => (
            <CategoryCard
              category={item}
              index={index}
              mode="list"
              onPress={() =>
                router.push({
                  pathname: "/category/[id]",
                  params: { id: String(item.id) },
                })
              }
              onLongPress={() => setActionTarget(item)}
            />
          )}
          ListHeaderComponent={
            <View>
              <SummaryBanner total={totalAcrossAll} entryCount={totalEntries} />
              <View style={styles.sectionRow}>
                <AppText variant="label" tone="muted">
                  Categories
                </AppText>
                <AppText variant="caption" tone="muted">
                  {categories.length} total
                </AppText>
              </View>
            </View>
          }
          contentContainerStyle={{
            paddingHorizontal: 18,
            paddingBottom: bottomPad,
          }}
        />
      )}

      {/* Bottom-left view toggle */}
      <View
        style={[
          styles.toggleWrap,
          {
            backgroundColor: c.card,
            borderColor: c.border,
            bottom: (isWeb ? 34 : insets.bottom) + 22,
          },
        ]}
      >
        <ToggleBtn
          active={viewMode === "grid"}
          icon="grid"
          onPress={() => {
            haptics.light();
            void setViewMode("grid");
          }}
        />
        <View style={[styles.toggleDivider, { backgroundColor: c.border }]} />
        <ToggleBtn
          active={viewMode === "list"}
          icon="list"
          onPress={() => {
            haptics.light();
            void setViewMode("list");
          }}
        />
      </View>

      {/* FAB */}
      <Pressable
        onPress={() => {
          haptics.medium();
          setShowCreate(true);
        }}
        accessibilityLabel="Create category"
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: pressed ? c.foreground : c.primary,
            bottom: (isWeb ? 34 : insets.bottom) + 22,
          },
        ]}
      >
        <Feather name="plus" size={26} color={c.primaryForeground} />
      </Pressable>

      <CategoryFormSheet
        visible={showCreate || !!editing}
        editing={editing}
        onClose={() => {
          setShowCreate(false);
          setEditing(null);
        }}
      />

      <CategoryActionSheet
        visible={!!actionTarget}
        category={actionTarget}
        onClose={() => setActionTarget(null)}
        onEdit={() => {
          const target = actionTarget;
          setActionTarget(null);
          setTimeout(() => setEditing(target), 200);
        }}
        onDelete={() => {
          const target = actionTarget;
          setActionTarget(null);
          setTimeout(() => setConfirmDelete(target), 200);
        }}
      />

      <ConfirmDialog
        visible={!!confirmDelete}
        title={`Delete "${confirmDelete?.name ?? ""}"?`}
        message="This will permanently delete all expenses and receipts in this category."
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (!confirmDelete) return;
          await deleteCategory(confirmDelete.id);
          setConfirmDelete(null);
        }}
        onCancel={() => setConfirmDelete(null)}
      />
    </View>
  );
}

function ToggleBtn({
  active,
  icon,
  onPress,
}: {
  active: boolean;
  icon: "grid" | "list";
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.toggleBtn,
        {
          backgroundColor: active ? c.foreground : pressed ? c.secondary : "transparent",
        },
      ]}
      accessibilityLabel={icon === "grid" ? "Grid view" : "List view"}
    >
      <Feather
        name={icon}
        size={16}
        color={active ? c.background : c.mutedForeground}
      />
    </Pressable>
  );
}

function chunkPairs(arr: CategoryWithStats[]): CategoryWithStats[][] {
  const out: CategoryWithStats[][] = [];
  for (let i = 0; i < arr.length; i += 2) out.push(arr.slice(i, i + 2));
  return out;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingHorizontal: 20,
    paddingBottom: 18,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
  sectionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 18,
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  gridRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  gridSpacer: { flex: 1 },
  toggleWrap: {
    position: "absolute",
    left: 18,
    flexDirection: "row",
    alignItems: "center",
    height: 44,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    overflow: "hidden",
  },
  toggleBtn: {
    width: 48,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  toggleDivider: { width: StyleSheet.hairlineWidth, height: "60%" },
  fab: {
    position: "absolute",
    right: 18,
    width: 60,
    height: 60,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
});
