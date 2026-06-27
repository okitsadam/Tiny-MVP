import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CategoryChips } from "@/src/components/CategoryChips";
import { CheckInBanner } from "@/src/components/CheckInBanner";
import { EditMemorySheet, type MemoryDraft } from "@/src/components/EditMemorySheet";
import { MemoryCard } from "@/src/components/MemoryCard";
import { Toast } from "@/src/components/Toast";
import { VoiceCaptureSheet } from "@/src/components/VoiceCaptureSheet";
import { type CategoryId } from "@/src/constants/categories";
import { colors, radius, spacing, typography } from "@/src/constants/theme";
import {
  dismissForToday,
  getStaleMemories,
  isDismissedToday,
} from "@/src/utils/checkin";
import { getHotSpots } from "@/src/utils/hotspots";
import {
  addOrRelocateMemory,
  archiveMemory,
  deleteMemory,
  isArchived,
  loadAll,
  searchMemories,
  updateMemory,
  type Memory,
} from "@/src/utils/memories";
import { parseMemory } from "@/src/utils/parser";

type ToastState = { message: string; kind: "success" | "warning" | "error" } | null;

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [memories, setMemories] = useState<Memory[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<CategoryId | "all">("all");
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [editing, setEditing] = useState<Memory | null>(null);
  const [draft, setDraft] = useState<MemoryDraft | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const [checkInDismissed, setCheckInDismissed] = useState(true);

  const refresh = useCallback(async () => {
    const all = await loadAll();
    setMemories(all);
  }, []);

  useEffect(() => {
    refresh().finally(() => setLoaded(true));
    isDismissedToday().then((v) => setCheckInDismissed(v));
  }, [refresh]);

  // Reload when the user returns from settings (import may have changed data).
  useEffect(() => {
    const id = setInterval(() => {
      if (!editOpen && !voiceOpen) refresh();
    }, 1500);
    return () => clearInterval(id);
  }, [editOpen, voiceOpen, refresh]);

  const visible = useMemo(() => {
    const active = memories.filter((m) => !isArchived(m));
    const searched = searchMemories(active, query);
    if (filter === "all") return searched;
    return searched.filter((m) => m.category === filter);
  }, [memories, query, filter]);

  // Only surface a check-in if there's nothing to filter against and the user
  // hasn't dismissed it today. Hidden during search to keep the answer card
  // the primary focus.
  const staleItems = useMemo(() => {
    if (checkInDismissed || query.trim().length > 0) return [];
    return getStaleMemories(memories);
  }, [memories, checkInDismissed, query]);

  // Hot spots — most-used locations. Suggested as 1-tap chips when creating
  // a new memory. Recomputed any time the vault changes.
  const hotSpots = useMemo(() => getHotSpots(memories), [memories]);

  const handleVoiceContinue = (transcript: string) => {
    const parsed = parseMemory(transcript);
    setVoiceOpen(false);
    setEditing(null);
    setDraft({
      object: parsed.object,
      location: parsed.location,
      category: parsed.category,
      note: transcript,
    });
    setEditOpen(true);
  };

  const handleSave = async (next: MemoryDraft) => {
    if (editing) {
      // Editing an existing memory is a "correction" — never auto-merges or
      // pushes to history. The user's intent is to fix, not relocate.
      await updateMemory(editing.id, next);
      setToast({ message: "Memory updated", kind: "success" });
    } else {
      const result = await addOrRelocateMemory(next);
      if (result.relocated && result.previousLocation) {
        setToast({
          message: `Moved "${result.memory.object}". Old spot: ${result.previousLocation}`,
          kind: "success",
        });
      } else {
        setToast({ message: "Memory saved", kind: "success" });
      }
    }
    setEditOpen(false);
    setEditing(null);
    setDraft(null);
    await refresh();
  };

  const handleDelete = async (m: Memory) => {
    await deleteMemory(m.id);
    setToast({ message: "Memory deleted", kind: "warning" });
    await refresh();
  };

  const handleFoundIt = async (m: Memory) => {
    await archiveMemory(m.id);
    setToast({ message: `Found "${m.object}" — moved to archive`, kind: "success" });
    await refresh();
  };

  const handleDismissCheckIn = async () => {
    await dismissForToday();
    setCheckInDismissed(true);
  };

  const handleEditOpen = (m: Memory) => {
    setEditing(m);
    setDraft(null);
    setEditOpen(true);
  };

  const handleDeleteFromSheet = async () => {
    if (!editing) return;
    await deleteMemory(editing.id);
    setEditOpen(false);
    setEditing(null);
    setToast({ message: "Memory deleted", kind: "warning" });
    await refresh();
  };

  const showSearchAnswer = query.trim().length > 0 && visible.length > 0;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.kicker}>Tiny MVP</Text>
          <Text style={styles.subhead}>Memory Vault Pal · know where you put it.</Text>
        </View>
        <Pressable
          onPress={() => router.push("/settings")}
          hitSlop={12}
          style={styles.gearBtn}
          testID="open-settings"
        >
          <Ionicons name="settings-outline" size={22} color={colors.onSurface} />
        </Pressable>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={colors.info} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Where's my…?"
          placeholderTextColor={colors.info}
          style={styles.searchInput}
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
          testID="search-input"
        />
        {query.length > 0 ? (
          <Pressable onPress={() => setQuery("")} hitSlop={10} testID="search-clear">
            <Ionicons name="close-circle" size={18} color={colors.info} />
          </Pressable>
        ) : null}
      </View>

      <CategoryChips selected={filter} onChange={setFilter} />

      <CheckInBanner
        items={staleItems}
        onFound={handleFoundIt}
        onDismiss={handleDismissCheckIn}
      />

      {showSearchAnswer ? (
        <View style={styles.answerCard} testID="search-answer">
          <Text style={styles.answerKicker}>Best match</Text>
          <Text style={styles.answerObject} numberOfLines={1}>{visible[0].object}</Text>
          <Text style={styles.answerLocation} numberOfLines={3}>
            is {visible[0].location}
          </Text>
          <Text style={styles.answerMeta}>
            Saved {new Date(visible[0].savedAt).toLocaleDateString()}
          </Text>
        </View>
      ) : null}

      <FlatList
        data={visible}
        keyExtractor={(m) => m.id}
        renderItem={({ item }) => (
          <MemoryCard
            memory={item}
            onPress={handleEditOpen}
            onDelete={handleDelete}
            onFoundIt={handleFoundIt}
          />
        )}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: 140 + insets.bottom,
          gap: spacing.md,
        }}
        ListEmptyComponent={
          loaded ? (
            <View style={styles.empty} testID="empty-state">
              <View style={styles.emptyIcon}>
                <Ionicons name="mic-outline" size={36} color={colors.brandPrimary} />
              </View>
              <Text style={styles.emptyTitle}>
                {query ? "Nothing matches that." : "No memories yet."}
              </Text>
              <Text style={styles.emptyBody}>
                {query
                  ? "Try a different word, or save a new memory."
                  : "Tap the mic to log where you put something. Tap the checkmark on a card when you find it."}
              </Text>
            </View>
          ) : null
        }
      />

      {/* Sticky bottom mic button */}
      <View
        style={[
          styles.fabWrap,
          { paddingBottom: insets.bottom + spacing.lg, pointerEvents: "box-none" },
        ]}
      >
        <Pressable
          onPress={() => setVoiceOpen(true)}
          style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
          testID="start-talking-button"
        >
          <Ionicons name="mic" size={22} color={colors.onBrandPrimary} />
          <Text style={styles.fabLabel}>Start Talking</Text>
        </Pressable>
      </View>

      <VoiceCaptureSheet
        visible={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        onContinue={handleVoiceContinue}
      />

      <EditMemorySheet
        visible={editOpen}
        memory={editing}
        initialDraft={draft}
        hotSpots={hotSpots}
        onClose={() => {
          setEditOpen(false);
          setEditing(null);
          setDraft(null);
        }}
        onSave={handleSave}
        onDelete={editing ? handleDeleteFromSheet : undefined}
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
    alignItems: "flex-start",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.md,
  },
  kicker: {
    fontSize: typography.display,
    fontWeight: "800",
    color: colors.onSurface,
    letterSpacing: -0.4,
  },
  subhead: {
    marginTop: 2,
    fontSize: typography.base,
    color: colors.muted,
  },
  gearBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  searchWrap: {
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: typography.lg,
    color: colors.onSurface,
    paddingVertical: Platform.OS === "android" ? 0 : 6,
  },
  answerCard: {
    marginTop: spacing.sm,
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.brandSecondary,
    borderWidth: 1,
    borderColor: colors.brandPrimary,
  },
  answerKicker: {
    fontSize: typography.sm,
    color: colors.onBrandSecondary,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  answerObject: {
    fontSize: typography.xl,
    fontWeight: "800",
    color: colors.onBrandSecondary,
  },
  answerLocation: {
    marginTop: 2,
    fontSize: typography.lg,
    color: colors.onBrandSecondary,
    lineHeight: 22,
  },
  answerMeta: {
    marginTop: spacing.sm,
    fontSize: typography.sm,
    color: colors.onBrandTertiary,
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
  fabWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    paddingHorizontal: spacing.lg,
  },
  fab: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 60,
    minWidth: 220,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    backgroundColor: colors.brandPrimary,
    boxShadow: "0 8px 16px rgba(0,0,0,0.18)",
    elevation: 10,
  },
  fabPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.98 }],
  },
  fabLabel: {
    color: colors.onBrandPrimary,
    fontSize: typography.lg,
    fontWeight: "700",
  },
});
