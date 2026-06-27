import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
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

import { colors, radius, spacing, typography } from "@/src/constants/theme";
import { useSpeech } from "@/src/hooks/use-speech";

type Props = {
  visible: boolean;
  onClose: () => void;
  onContinue: (transcript: string) => void;
};

// Combined voice-capture + transcript-edit modal. Opens when user taps the mic.
export function VoiceCaptureSheet({ visible, onClose, onContinue }: Props) {
  const insets = useSafeAreaInsets();
  const { height: winH } = useWindowDimensions();
  const speech = useSpeech();
  const [text, setText] = useState("");
  const [autoStarted, setAutoStarted] = useState(false);

  // Mirror live transcript into the editable text input.
  useEffect(() => {
    if (speech.transcript) setText(speech.transcript);
  }, [speech.transcript]);

  // Auto-start mic when the sheet opens (only once per opening).
  useEffect(() => {
    if (!visible) {
      setAutoStarted(false);
      setText("");
      return;
    }
    if (visible && !autoStarted && speech.available) {
      setAutoStarted(true);
      speech.start();
    }
  }, [visible, autoStarted, speech]);

  const handleClose = () => {
    if (speech.listening) speech.stop();
    speech.reset();
    setText("");
    onClose();
  };

  const handleContinue = () => {
    if (speech.listening) speech.stop();
    onContinue(text.trim());
  };

  const canContinue = text.trim().length > 0;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <View style={[styles.scrim, webFixed]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ width: "100%" }}
        >
          <View
            style={[
              styles.sheet,
              { paddingBottom: insets.bottom + spacing.lg, maxHeight: winH * 0.9 },
            ]}
          >
            <View style={styles.handle} />

            <View style={styles.header}>
              <Text style={styles.title} testID="voice-sheet-title">New memory</Text>
              <Pressable
                onPress={handleClose}
                hitSlop={12}
                style={styles.closeBtn}
                testID="voice-sheet-close"
              >
                <Ionicons name="close" size={22} color={colors.onSurface} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.body}
              contentContainerStyle={styles.bodyContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.statusRow}>
                {speech.listening ? (
                  <>
                    <ActivityIndicator size="small" color={colors.brandPrimary} />
                    <Text style={styles.statusText} testID="voice-sheet-status">Listening…</Text>
                  </>
                ) : speech.available ? (
                  <Text style={styles.statusHint} testID="voice-sheet-status">
                    Tap the mic to talk, or type below.
                  </Text>
                ) : (
                  <Text style={styles.statusHint} testID="voice-sheet-status">
                    Voice is unavailable here — type below instead.
                  </Text>
                )}
              </View>

              <TextInput
                value={text}
                onChangeText={setText}
                placeholder='Say or type: "I put my passport in the top drawer under the blue folder."'
                placeholderTextColor={colors.info}
                multiline
                style={styles.transcript}
                testID="voice-sheet-transcript"
              />

              {speech.error ? (
                <Text style={styles.errorText} testID="voice-sheet-error">{speech.error}</Text>
              ) : null}
            </ScrollView>

            <View style={styles.actions}>
              <Pressable
                onPress={() => (speech.listening ? speech.stop() : speech.start())}
                style={[styles.micBtn, speech.listening && styles.micBtnActive]}
                testID="voice-sheet-mic"
              >
                <Ionicons
                  name={speech.listening ? "stop" : "mic"}
                  size={22}
                  color={speech.listening ? "#fff" : colors.brandPrimary}
                />
                <Text
                  style={[styles.micLabel, speech.listening && styles.micLabelActive]}
                >
                  {speech.listening ? "Stop" : "Start Talking"}
                </Text>
              </Pressable>

              <Pressable
                onPress={handleContinue}
                disabled={!canContinue}
                style={[styles.continueBtn, !canContinue && styles.continueBtnDisabled]}
                testID="voice-sheet-continue"
              >
                <Text style={styles.continueLabel}>Save Memory</Text>
                <Ionicons name="arrow-forward" size={18} color={colors.onBrandPrimary} />
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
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
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.lg,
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
    marginBottom: spacing.md,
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
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.md,
    minHeight: 24,
  },
  body: {
    flexGrow: 0,
  },
  bodyContent: {
    paddingBottom: spacing.sm,
  },
  statusText: {
    fontSize: typography.base,
    color: colors.brandPrimary,
    fontWeight: "600",
  },
  statusHint: {
    fontSize: typography.base,
    color: colors.muted,
  },
  transcript: {
    minHeight: 96,
    maxHeight: 200,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    fontSize: typography.lg,
    color: colors.onSurface,
    textAlignVertical: "top",
    lineHeight: 24,
  },
  errorText: {
    marginTop: spacing.sm,
    color: colors.error,
    fontSize: typography.sm,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.lg,
    alignItems: "center",
  },
  micBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 52,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.brandSecondary,
    borderWidth: 1,
    borderColor: colors.brandPrimary,
  },
  micBtnActive: {
    backgroundColor: colors.error,
    borderColor: colors.error,
  },
  micLabel: {
    color: colors.brandPrimary,
    fontWeight: "700",
    fontSize: typography.base,
  },
  micLabelActive: {
    color: "#fff",
  },
  continueBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.brandPrimary,
  },
  continueBtnDisabled: {
    backgroundColor: colors.borderStrong,
  },
  continueLabel: {
    color: colors.onBrandPrimary,
    fontWeight: "700",
    fontSize: typography.lg,
  },
});

// RN-Web Modal mounts inline; absolute position anchors to the (possibly
// over-tall) document body. Force-anchor to the visible viewport on web.
const webFixed =
  Platform.OS === "web" ? ({ position: "fixed" } as unknown as object) : null;
