import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

import { colors, radius, spacing, typography } from "@/src/constants/theme";

type ToastKind = "success" | "warning" | "error";

type Props = {
  message: string | null;
  kind?: ToastKind;
  onHide: () => void;
};

const ICONS: Record<ToastKind, string> = {
  success: "checkmark-circle",
  warning: "alert-circle",
  error: "close-circle",
};

const BG: Record<ToastKind, string> = {
  success: "#2A3D2F",
  warning: "#7A4A00",
  error: "#7A1F1A",
};

export function Toast({ message, kind = "success", onHide }: Props) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!message) return;
    Animated.timing(opacity, {
      toValue: 1,
      duration: 180,
      useNativeDriver: true,
    }).start();
    const t = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start(() => onHide());
    }, 2200);
    return () => clearTimeout(t);
  }, [message, opacity, onHide]);

  if (!message) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.wrap, { opacity, backgroundColor: BG[kind] }]}
      testID="toast"
    >
      <Ionicons name={ICONS[kind] as never} size={20} color="#fff" />
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    top: 80,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
    maxWidth: "92%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 8,
  },
  text: {
    color: colors.onSurfaceInverse,
    fontSize: typography.base,
    fontWeight: "600",
    flexShrink: 1,
  },
});
