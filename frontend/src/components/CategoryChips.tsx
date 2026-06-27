import { Ionicons } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { CATEGORIES, type CategoryId } from "@/src/constants/categories";
import { colors, radius, spacing, typography } from "@/src/constants/theme";

type Props = {
  selected: CategoryId | "all";
  onChange: (next: CategoryId | "all") => void;
  testIDPrefix?: string;
};

// Horizontally scrollable category chip row. Chips do NOT wrap, ever.
// Sized: chip 36pt, row 56pt — matches design system spec.
export function CategoryChips({ selected, onChange, testIDPrefix = "category-chip" }: Props) {
  const items: { id: CategoryId | "all"; label: string; icon: string }[] = [
    { id: "all", label: "All", icon: "albums-outline" },
    ...CATEGORIES.map((c) => ({ id: c.id, label: c.label, icon: c.icon })),
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={styles.scroll}
      testID="category-chips-scroll"
    >
      {items.map((c) => {
        const active = c.id === selected;
        return (
          <Pressable
            key={c.id}
            onPress={() => onChange(c.id)}
            style={[styles.chip, active && styles.chipActive]}
            testID={`${testIDPrefix}-${c.id}`}
          >
            <Ionicons
              name={c.icon as never}
              size={16}
              color={active ? colors.onBrandPrimary : colors.onSurfaceTertiary}
            />
            <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
              {c.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    height: 56,
    flexGrow: 0,
  },
  row: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    alignItems: "center",
    height: 56,
  },
  chip: {
    height: 36,
    flexShrink: 0,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  chipActive: {
    backgroundColor: colors.brandPrimary,
    borderColor: colors.brandPrimary,
  },
  label: {
    fontSize: typography.base,
    color: colors.onSurfaceTertiary,
    fontWeight: "500",
  },
  labelActive: {
    color: colors.onBrandPrimary,
    fontWeight: "600",
  },
});
