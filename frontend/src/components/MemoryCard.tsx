import { Ionicons } from "@expo/vector-icons";
import { useRef } from "react";
import {
  type GestureResponderEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from "react-native-gesture-handler/ReanimatedSwipeable";

import { CATEGORIES } from "@/src/constants/categories";
import { colors, radius, spacing, typography } from "@/src/constants/theme";
import { formatSavedDate } from "@/src/utils/date";
import type { Memory } from "@/src/utils/memories";

type Props = {
  memory: Memory;
  onPress: (m: Memory) => void;
  onDelete: (m: Memory) => void;
  onFoundIt?: (m: Memory) => void;
  showFoundAction?: boolean;
  showRestoreAction?: boolean;
  onRestore?: (m: Memory) => void;
};

export function MemoryCard({
  memory,
  onPress,
  onDelete,
  onFoundIt,
  showFoundAction = true,
  showRestoreAction = false,
  onRestore,
}: Props) {
  const cat = CATEGORIES.find((c) => c.id === memory.category);
  const swipeRef = useRef<SwipeableMethods>(null);
  // Tracks whether the swipe row is open / mid-gesture. Used to swallow taps
  // on the underlying card so a drag doesn't accidentally open the edit sheet.
  const swipeOpenRef = useRef(false);

  const handleCardPress = () => {
    if (swipeOpenRef.current) {
      swipeRef.current?.close();
      return;
    }
    onPress(memory);
  };

  const renderRightActions = () => {
    if (showRestoreAction) {
      return (
        <Pressable
          onPress={() => {
            swipeRef.current?.close();
            onRestore?.(memory);
          }}
          style={[styles.swipeAction, styles.restoreAction]}
          testID={`memory-card-restore-swipe-${memory.id}`}
        >
          <Ionicons name="arrow-undo" size={22} color="#fff" />
          <Text style={styles.swipeActionLabel}>Restore</Text>
        </Pressable>
      );
    }
    if (!showFoundAction) return null;
    return (
      <Pressable
        onPress={() => {
          swipeRef.current?.close();
          onFoundIt?.(memory);
        }}
        style={[styles.swipeAction, styles.foundAction]}
        testID={`memory-card-found-swipe-${memory.id}`}
      >
        <Ionicons name="checkmark-circle" size={22} color="#fff" />
        <Text style={styles.swipeActionLabel}>Found it</Text>
      </Pressable>
    );
  };

  const card = (
    <Pressable
      onPress={handleCardPress}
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
        <View style={styles.headerActions}>
          {showFoundAction && onFoundIt ? (
            <Pressable
              onPress={(e: GestureResponderEvent) => {
                e.stopPropagation?.();
                swipeRef.current?.close();
                onFoundIt(memory);
              }}
              hitSlop={12}
              style={styles.foundBtn}
              testID={`memory-card-found-${memory.id}`}
              accessibilityLabel="I found it"
            >
              <Ionicons name="checkmark-circle" size={20} color={colors.brandPrimary} />
            </Pressable>
          ) : null}
          {showRestoreAction && onRestore ? (
            <Pressable
              onPress={(e: GestureResponderEvent) => {
                e.stopPropagation?.();
                swipeRef.current?.close();
                onRestore(memory);
              }}
              hitSlop={12}
              style={styles.foundBtn}
              testID={`memory-card-restore-${memory.id}`}
              accessibilityLabel="Restore"
            >
              <Ionicons name="arrow-undo" size={18} color={colors.brandPrimary} />
            </Pressable>
          ) : null}
          <Pressable
            onPress={(e: GestureResponderEvent) => {
              e.stopPropagation?.();
              onDelete(memory);
            }}
            hitSlop={12}
            style={styles.deleteBtn}
            testID={`memory-card-delete-${memory.id}`}
          >
            <Ionicons name="trash-outline" size={18} color={colors.error} />
          </Pressable>
        </View>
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

      {memory.history && memory.history.length > 0 ? (
        <View style={styles.history} testID={`memory-card-history-${memory.id}`}>
          <Text style={styles.historyHeader}>Previously</Text>
          {memory.history.map((h, i) => (
            <View key={i} style={styles.historyRow}>
              <Ionicons name="ellipse" size={4} color={colors.info} style={styles.historyDot} />
              <Text style={styles.historyText} numberOfLines={1}>
                {h.location}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Pressable>
  );

  // Skip Swipeable entirely if no swipe actions are wired up.
  if (!showFoundAction && !showRestoreAction) return card;

  return (
    <ReanimatedSwipeable
      ref={swipeRef}
      friction={2}
      rightThreshold={48}
      renderRightActions={renderRightActions}
      overshootRight={false}
      containerStyle={styles.swipeContainer}
      onSwipeableWillOpen={() => {
        swipeOpenRef.current = true;
      }}
      onSwipeableWillClose={() => {
        // Keep flag set briefly so the closing tap (RN-Web fires onPress on
        // the underlying Pressable after a drag) is still swallowed.
        setTimeout(() => {
          swipeOpenRef.current = false;
        }, 250);
      }}
    >
      {card}
    </ReanimatedSwipeable>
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
  foundBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.brandTertiary,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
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
  history: {
    marginTop: 2,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
    gap: 4,
  },
  historyHeader: {
    fontSize: typography.sm,
    fontWeight: "700",
    color: colors.onSurfaceTertiary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  historyDot: {
    width: 8,
    textAlign: "center",
  },
  historyText: {
    flex: 1,
    fontSize: typography.sm,
    color: colors.muted,
    textDecorationLine: "line-through",
  },
  swipeContainer: {
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  swipeAction: {
    width: 96,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    marginLeft: spacing.sm,
    borderRadius: radius.lg,
  },
  foundAction: {
    backgroundColor: colors.brandPrimary,
  },
  restoreAction: {
    backgroundColor: colors.info,
  },
  swipeActionLabel: {
    color: "#fff",
    fontSize: typography.sm,
    fontWeight: "700",
  },
});
