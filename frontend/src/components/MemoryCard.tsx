import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { CATEGORIES } from "@/src/constants/categories";
import { colors, radius, spacing, typography } from "@/src/constants/theme";
import { formatSavedDate } from "@/src/utils/date";
import type { Memory } from "@/src/utils/memories";

type Props = {
  memory: Memory;
  onPress: (m: Memory) => void;
  onDelete: (m: Memory) => void;
};

export function MemoryCard({ memory, onPress, onDelete }: Props) {
  const cat = CATEGORIES.find((c) => c.id === memory.category);
  return (
    <Pressable
      onPress={() => onPress(memory)}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      testID={`memory-card-${memory.id}`}
    >
      <View style={styles.header}>
        <View style={styles.iconBubble}>
          <Ionicons
            name={(cat?.icon ?? "cube-outline") as never}
            size={18}
            color={colors.brandPrimary}
          />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.object} numberOfLines={1} testID={`memory-card-object-${memory.id}`}>
            {memory.object || "Untitled"}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {cat?.label ?? "Other"} · {formatSavedDate(memory.savedAt)}
          </Text>
        </View>
        <Pressable
          onPress={() => onDelete(memory)}
          hitSlop={12}
          style={styles.deleteBtn}
          testID={`memory-card-delete-${memory.id}`}
        >
          <Ionicons name="trash-outline" size={18} color={colors.error} />
        </Pressable>
      </View>

      <View style={styles.locationRow}>
        <Ionicons name="location-outline" size={16} color={colors.onSurfaceTertiary} />
        <Text style={styles.location} numberOfLines={2} testID={`memory-card-location-${memory.id}`}>
          {memory.location || "No location"}
        </Text>
      </View>

      {memory.note ? (
        <Text style={styles.note} numberOfLines={2}>
          “{memory.note}”
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  cardPressed: {
    backgroundColor: colors.surfaceTertiary,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  iconBubble: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.brandTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  object: {
    fontSize: typography.lg,
    fontWeight: "700",
    color: colors.onSurface,
  },
  meta: {
    marginTop: 2,
    fontSize: typography.sm,
    color: colors.info,
  },
  deleteBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceTertiary,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
  },
  location: {
    flex: 1,
    fontSize: typography.base,
    color: colors.onSurface,
    lineHeight: 20,
  },
  note: {
    fontSize: typography.sm,
    color: colors.muted,
    fontStyle: "italic",
    lineHeight: 18,
  },
});
