import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MemoryCard } from "@/src/components/MemoryCard";
import { Toast } from "@/src/components/Toast";
import { colors, radius, spacing, typography } from "@/src/constants/theme";
import {
  deleteMemory,
  isArchived,
  loadAll,
  unarchiveMemory,
  type Memory,
} from "@/src/utils/memories";

type ToastState = { message: string; kind: "success" | "warning" | "error" } | null;

export default function Archive() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [archived, setArchived] = useState<Memory[]>([]);
  const [toast, setToast] = useState<ToastState>(null);

  const refresh = useCallback(async () => {
    const all = await loadAll();
    setArchived(all.filter(isArchived));
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const handleRestore = async (m: Memory) => {
    await unarchiveMemory(m.id);
    setToast({ message: `"${m.object}" restored`, kind: "success" });
    await refresh();
  };

  const handleDelete = async (m: Memory) => {
    await deleteMemory(m.id);
    setToast({ message: "Memory deleted", kind: "warning" });
    await refresh();
  };

  // Tapping a card in archive opens nothing — restore is the primary action.
  const noop = () => {};

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          style={styles.backBtn}
          testID="archive-back"
        >
          <Ionicons name="chevron-back" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.title}>Found things</Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={archived}
        keyExtractor={(m) => m.id}
        renderItem={({ item }) => (
          <MemoryCard
            memory={item}
            onPress={noop}
            onDelete={handleDelete}
            showFoundAction={false}
            showRestoreAction
            onRestore={handleRestore}
          />
        )}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: insets.bottom + spacing.xl,
          gap: spacing.md,
        }}
        ListHeaderComponent={
          archived.length > 0 ? (
            <Text style={styles.hint} testID="archive-hint">
              Tap the undo button on a card to restore it. {archived.length}{" "}
              {archived.length === 1 ? "item" : "items"} archived.
            </Text>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.empty} testID="archive-empty">
            <View style={styles.emptyIcon}>
              <Ionicons name="checkmark-circle-outline" size={36} color={colors.brandPrimary} />
            </View>
            <Text style={styles.emptyTitle}>No archived memories yet.</Text>
            <Text style={styles.emptyBody}>
              When you find an item, tap the checkmark on its card to move it here.
            </Text>
          </View>
        }
      />

      <Toast
        message={toast?.message ?? null}
        kind={toast?.kind ?? "success"}
        onHide={() => setToast(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    flex: 1,
    textAlign: "center",
    fontSize: typography.xl,
    fontWeight: "700",
    color: colors.onSurface,
  },
  hint: {
    fontSize: typography.sm,
    color: colors.muted,
    paddingHorizontal: spacing.xs,
    paddingBottom: spacing.sm,
  },
  empty: {
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxxl,
    gap: spacing.sm,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    backgroundColor: colors.brandTertiary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  emptyTitle: {
    fontSize: typography.xl,
    fontWeight: "700",
    color: colors.onSurface,
    textAlign: "center",
  },
  emptyBody: {
    fontSize: typography.base,
    color: colors.muted,
    textAlign: "center",
    lineHeight: 20,
  },
});
