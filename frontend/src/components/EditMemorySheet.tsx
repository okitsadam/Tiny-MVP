import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CATEGORIES, type CategoryId } from "@/src/constants/categories";
import { colors, radius, spacing, typography } from "@/src/constants/theme";
import type { Memory } from "@/src/utils/memories";

type Draft = {
  object: string;
  location: string;
  category: CategoryId;
  note: string;
};

type Props = {
  visible: boolean;
  // When provided, we're editing an existing memory; otherwise we're creating
  // one from a fresh transcript.
  memory?: Memory | null;
  initialDraft?: Draft | null;
  title?: string;
  // "Hot spots" — the user's most-used full locations. Shown above the
  // location input as 1-tap chips when creating a new memory. Hidden when
  // editing because edits are corrections, not relocations.
  hotSpots?: { label: string; value: string }[];
  onClose: () => void;
  onSave: (draft: Draft) => Promise<void>;
  onDelete?: () => Promise<void>;
};

const EMPTY: Draft = { object: "", location: "", category: "other", note: "" };

export function EditMemorySheet({
  visible,
  memory,
  initialDraft,
  title,
  hotSpots,
  onClose,
  onSave,
  onDelete,
}: Props) {
  const insets = useSafeAreaInsets();
  const { height: winH } = useWindowDimensions();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    if (memory) {
      setDraft({
        object: memory.object,
        location: memory.location,
        category: memory.category,
        note: memory.note,
      });
    } else if (initialDraft) {
      setDraft(initialDraft);
    } else {
      setDraft(EMPTY);
    }
  }, [visible, memory, initialDraft]);

  const canSave = draft.object.trim().length > 0 && draft.location.trim().length > 0 && !saving;

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      await onSave({
        object: draft.object.trim(),
        location: draft.location.trim(),
        category: draft.category,
        note: draft.note.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={[styles.scrim, webFixed]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.kav}
        >
          <View
            style={[
              styles.sheet,
              { paddingBottom: insets.bottom + spacing.lg, maxHeight: winH * 0.9 },
            ]}
          >
            <View style={styles.handle} />

            <View style={styles.header}>
              <Text style={styles.title} testID="edit-sheet-title">
                {title ?? (memory ? "Edit memory" : "Save memory")}
              </Text>
              <Pressable
                onPress={onClose}
                hitSlop={12}
                style={styles.closeBtn}
                testID="edit-sheet-close"
              >
                <Ionicons name="close" size={22} color={colors.onSurface} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.body}
              contentContainerStyle={{ paddingBottom: spacing.xl }}
              keyboardShouldPersistTaps="handled"
            >
              <Field label="What is it?">
                <TextInput
                  value={draft.object}
                  onChangeText={(t) => setDraft((d) => ({ ...d, object: t }))}
                  placeholder="e.g. Passport"
                  placeholderTextColor={colors.info}
                  style={styles.input}
                  autoCapitalize="words"
                  testID="edit-sheet-object-input"
                />
              </Field>

              <Field label="Where did you put it?">
                {!memory && hotSpots && hotSpots.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.hotspotRow}
                    style={styles.hotspotScroll}
                    testID="hotspots-row"
                  >
                    {hotSpots.map((h) => (
                      <Pressable
                        key={h.value}
                        onPress={() => setDraft((d) => ({ ...d, location: h.value }))}
                        style={styles.hotspotChip}
                        testID={`hotspot-${h.label.replace(/\s+/g, "-").toLowerCase()}`}
                      >
                        <Ionicons name="flash" size={12} color={colors.brandPrimary} />
                        <Text style={styles.hotspotLabel} numberOfLines={1}>
                          {h.label}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                ) : null}
                <TextInput
                  value={draft.location}
                  onChangeText={(t) => setDraft((d) => ({ ...d, location: t }))}
                  placeholder="e.g. top drawer under the blue folder"
                  placeholderTextColor={colors.info}
                  style={[styles.input, styles.inputMulti]}
                  multiline
                  testID="edit-sheet-location-input"
                />
              </Field>

              <Field label="Category">
                <View style={styles.categoryGrid}>
                  {CATEGORIES.map((c) => {
                    const active = draft.category === c.id;
                    return (
                      <Pressable
                        key={c.id}
                        onPress={() => setDraft((d) => ({ ...d, category: c.id }))}
                        style={[styles.catPill, active && styles.catPillActive]}
                        testID={`edit-sheet-category-${c.id}`}
                      >
                        <Ionicons
                          name={c.icon as never}
                          size={14}
                          color={active ? colors.onBrandPrimary : colors.onSurfaceTertiary}
                        />
                        <Text style={[styles.catPillLabel, active && styles.catPillLabelActive]}>
                          {c.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Field>

              <Field label="Original note (optional)">
                <TextInput
                  value={draft.note}
                  onChangeText={(t) => setDraft((d) => ({ ...d, note: t }))}
                  placeholder="What you originally said or typed"
                  placeholderTextColor={colors.info}
                  style={[styles.input, styles.inputMulti]}
                  multiline
                  testID="edit-sheet-note-input"
                />
              </Field>
            </ScrollView>

            <View style={styles.footer}>
              {onDelete ? (
                <Pressable
                  onPress={onDelete}
                  style={styles.destructiveBtn}
                  testID="edit-sheet-delete"
                >
                  <Ionicons name="trash-outline" size={18} color={colors.error} />
                  <Text style={styles.destructiveLabel}>Delete</Text>
                </Pressable>
              ) : (
                <View style={{ flex: 1 }} />
              )}
              <Pressable
                onPress={handleSave}
                disabled={!canSave}
                style={[styles.primaryBtn, !canSave && styles.primaryBtnDisabled]}
                testID="edit-sheet-save"
              >
                <Text style={styles.primaryLabel}>{saving ? "Saving…" : "Save"}</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  kav: {
    width: "100%",
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingTop: spacing.sm,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.borderStrong,
    alignSelf: "center",
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  title: {
    flex: 1,
    fontSize: typography.xl,
    fontWeight: "700",
    color: colors.onSurface,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    paddingHorizontal: spacing.lg,
  },
  field: {
    marginBottom: spacing.lg,
  },
  fieldLabel: {
    fontSize: typography.sm,
    fontWeight: "600",
    color: colors.onSurfaceTertiary,
    marginBottom: spacing.sm,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  input: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: typography.lg,
    color: colors.onSurface,
  },
  inputMulti: {
    minHeight: 72,
    textAlignVertical: "top",
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  catPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  catPillActive: {
    backgroundColor: colors.brandPrimary,
    borderColor: colors.brandPrimary,
  },
  catPillLabel: {
    fontSize: typography.base,
    color: colors.onSurfaceTertiary,
    fontWeight: "500",
  },
  catPillLabelActive: {
    color: colors.onBrandPrimary,
    fontWeight: "600",
  },
  hotspotScroll: {
    flexGrow: 0,
    marginBottom: spacing.sm,
  },
  hotspotRow: {
    gap: spacing.sm,
    paddingRight: spacing.sm,
  },
  hotspotChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 32,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.brandTertiary,
    borderWidth: 1,
    borderColor: colors.brandPrimary,
  },
  hotspotLabel: {
    fontSize: typography.sm,
    color: colors.onBrandTertiary,
    fontWeight: "600",
    maxWidth: 160,
  },
  footer: {
    flexDirection: "row",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.sm,
    alignItems: "center",
  },
  primaryBtn: {
    flex: 1,
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnDisabled: {
    backgroundColor: colors.borderStrong,
  },
  primaryLabel: {
    color: colors.onBrandPrimary,
    fontSize: typography.lg,
    fontWeight: "700",
  },
  destructiveBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.lg,
    height: 52,
  },
  destructiveLabel: {
    color: colors.error,
    fontSize: typography.base,
    fontWeight: "600",
  },
});

export type { Draft as MemoryDraft };

// RN-Web Modal mounts inline; absolute position anchors to document body. Use
// 'fixed' on web so the scrim is constrained to the visible viewport.
const webFixed =
  Platform.OS === "web" ? ({ position: "fixed" } as unknown as object) : null;
