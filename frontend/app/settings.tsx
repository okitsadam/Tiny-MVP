import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import { useFocusEffect, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { useCallback, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Toast } from "@/src/components/Toast";
import { colors, radius, spacing, typography } from "@/src/constants/theme";
import { isArchived, loadAll, saveAll, type Memory } from "@/src/utils/memories";

type ToastState = { message: string; kind: "success" | "warning" | "error" } | null;

export default function Settings() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [count, setCount] = useState(0);
  const [archivedCount, setArchivedCount] = useState(0);
  const [toast, setToast] = useState<ToastState>(null);

  const refresh = useCallback(async () => {
    const all = await loadAll();
    setCount(all.filter((m) => !isArchived(m)).length);
    setArchivedCount(all.filter(isArchived).length);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const handleExport = async () => {
    try {
      const all = await loadAll();
      const json = JSON.stringify(all, null, 2);
      const filename = `wdip-memories-${new Date().toISOString().slice(0, 10)}.json`;

      if (Platform.OS === "web") {
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
        setToast({ message: `Exported ${all.length} memories`, kind: "success" });
        return;
      }

      const uri = `${FileSystem.cacheDirectory}${filename}`;
      await FileSystem.writeAsStringAsync(uri, json, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: "application/json",
          dialogTitle: "Export memories",
          UTI: "public.json",
        });
      }
      setToast({ message: `Exported ${all.length} memories`, kind: "success" });
    } catch (e: any) {
      setToast({ message: `Export failed: ${e?.message ?? "unknown"}`, kind: "error" });
    }
  };

  const handleImport = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ["application/json", "text/plain"],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (res.canceled) return;
      const asset = res.assets?.[0];
      if (!asset?.uri) return;

      let content: string;
      if (Platform.OS === "web") {
        const r = await fetch(asset.uri);
        content = await r.text();
      } else {
        content = await FileSystem.readAsStringAsync(asset.uri, {
          encoding: FileSystem.EncodingType.UTF8,
        });
      }

      const parsed = JSON.parse(content);
      if (!Array.isArray(parsed)) throw new Error("File is not a JSON array");

      // Coerce minimal shape, drop anything obviously broken.
      const incoming: Memory[] = parsed
        .map((row: any, idx: number) => {
          if (!row || typeof row !== "object") return null;
          // Preserve history (and archive state) when present.
          const history = Array.isArray(row.history)
            ? row.history
                .filter((h: any) => h && typeof h.location === "string")
                .map((h: any) => ({
                  location: String(h.location).slice(0, 500),
                  replacedAt:
                    typeof h.replacedAt === "string"
                      ? h.replacedAt
                      : new Date().toISOString(),
                }))
            : undefined;
          return {
            id: typeof row.id === "string" ? row.id : `imp-${Date.now()}-${idx}`,
            object: String(row.object ?? "").slice(0, 200),
            location: String(row.location ?? "").slice(0, 500),
            category: String(row.category ?? "other") as Memory["category"],
            note: String(row.note ?? ""),
            savedAt:
              typeof row.savedAt === "string" ? row.savedAt : new Date().toISOString(),
            archivedAt: typeof row.archivedAt === "string" ? row.archivedAt : null,
            history,
          } as Memory;
        })
        .filter(Boolean) as Memory[];

      // Merge: dedupe by id, prefer newer (incoming) on conflict.
      const existing = await loadAll();
      const byId = new Map<string, Memory>();
      for (const m of existing) byId.set(m.id, m);
      for (const m of incoming) byId.set(m.id, m);
      const merged = Array.from(byId.values()).sort(
        (a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime(),
      );
      await saveAll(merged);
      await refresh();
      setToast({ message: `Imported ${incoming.length} memories`, kind: "success" });
    } catch (e: any) {
      setToast({ message: `Import failed: ${e?.message ?? "unknown"}`, kind: "error" });
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          style={styles.backBtn}
          testID="settings-back"
        >
          <Ionicons name="chevron-back" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.title}>Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.body}>
        <View style={styles.summary}>
          <Text style={styles.summaryNum} testID="settings-count">{count}</Text>
          <Text style={styles.summaryLabel}>
            {count === 1 ? "memory saved" : "memories saved"}
          </Text>
        </View>

        <Pressable
          style={styles.row}
          onPress={() => router.push("/archive")}
          testID="open-archive"
        >
          <View style={[styles.rowIcon, { backgroundColor: colors.brandTertiary }]}>
            <Ionicons name="archive-outline" size={20} color={colors.brandPrimary} />
          </View>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>Found things</Text>
            <Text style={styles.rowDesc} testID="archive-count">
              {archivedCount} {archivedCount === 1 ? "memory" : "memories"} archived
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.info} />
        </Pressable>

        <Text style={styles.sectionLabel}>Backup & restore</Text>

        <Pressable style={styles.row} onPress={handleExport} testID="export-button">
          <View style={[styles.rowIcon, { backgroundColor: colors.brandTertiary }]}>
            <Ionicons name="cloud-download-outline" size={20} color={colors.brandPrimary} />
          </View>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>Export memories</Text>
            <Text style={styles.rowDesc}>Save all memories to a JSON file</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.info} />
        </Pressable>

        <Pressable style={styles.row} onPress={handleImport} testID="import-button">
          <View style={[styles.rowIcon, { backgroundColor: colors.brandTertiary }]}>
            <Ionicons name="cloud-upload-outline" size={20} color={colors.brandPrimary} />
          </View>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>Import memories</Text>
            <Text style={styles.rowDesc}>Restore from a JSON file</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.info} />
        </Pressable>

        <Text style={styles.footer}>
          Memories are stored only on this device. Export periodically if you want a backup.
        </Text>
      </View>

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
  body: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  summary: {
    backgroundColor: colors.brandSecondary,
    borderRadius: radius.lg,
    padding: spacing.xl,
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  summaryNum: {
    fontSize: 44,
    fontWeight: "800",
    color: colors.onBrandSecondary,
  },
  summaryLabel: {
    marginTop: 4,
    fontSize: typography.base,
    color: colors.onBrandSecondary,
  },
  sectionLabel: {
    fontSize: typography.sm,
    fontWeight: "700",
    color: colors.onSurfaceTertiary,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontSize: typography.lg,
    fontWeight: "600",
    color: colors.onSurface,
  },
  rowDesc: {
    fontSize: typography.sm,
    color: colors.muted,
    marginTop: 2,
  },
  footer: {
    marginTop: spacing.xl,
    fontSize: typography.sm,
    color: colors.muted,
    lineHeight: 20,
  },
});
