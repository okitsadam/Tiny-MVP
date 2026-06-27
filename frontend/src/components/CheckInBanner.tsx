import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radius, spacing, typography } from "@/src/constants/theme";
import { daysSinceSaved } from "@/src/utils/checkin";
import type { Memory } from "@/src/utils/memories";

type Props = {
  items: Memory[];
  onFound: (m: Memory) => void;
  onDismiss: () => void;
};

export function CheckInBanner({ items, onFound, onDismiss }: Props) {
  if (items.length === 0) return null;
  return (
    <View style={styles.wrap} testID="checkin-banner">
      <View style={styles.header}>
        <View style={styles.iconBubble}>
          <Ionicons name="time-outline" size={18} color={colors.brandPrimary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Quick check-in</Text>
          <Text style={styles.sub}>
            {items.length === 1
              ? "Still need to find this?"
              : `Still need to find any of these ${items.length}?`}
          </Text>
        </View>
        <Pressable
          onPress={onDismiss}
          hitSlop={10}
          style={styles.closeBtn}
          testID="checkin-dismiss"
        >
          <Ionicons name="close" size={18} color={colors.onSurfaceTertiary} />
        </Pressable>
      </View>

      <View style={styles.list}>
        {items.map((m) => (
          <Pressable
            key={m.id}
            onPress={() => onFound(m)}
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            testID={`checkin-found-${m.id}`}
          >
            <View style={styles.rowText}>
              <Text style={styles.object} numberOfLines={1}>
                {m.object || "Untitled"}
              </Text>
              <Text style={styles.meta} numberOfLines={1}>
                {daysSinceSaved(m)} days ago · {m.location}
              </Text>
            </View>
            <View style={styles.foundPill}>
              <Ionicons name="checkmark" size={14} color={colors.onBrandPrimary} />
              <Text style={styles.foundPillLabel}>Found it</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.brandSecondary,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.brandPrimary,
    gap: spacing.sm,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  iconBubble: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.brandTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: typography.lg,
    fontWeight: "700",
    color: colors.onBrandSecondary,
  },
  sub: {
    fontSize: typography.sm,
    color: colors.onBrandTertiary,
    marginTop: 1,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  list: {
    gap: spacing.xs,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowPressed: {
    backgroundColor: colors.surfaceTertiary,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  object: {
    fontSize: typography.base,
    fontWeight: "600",
    color: colors.onSurface,
  },
  meta: {
    fontSize: typography.sm,
    color: colors.muted,
    marginTop: 1,
  },
  foundPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.brandPrimary,
  },
  foundPillLabel: {
    color: colors.onBrandPrimary,
    fontSize: typography.sm,
    fontWeight: "700",
  },
});
