// Thin wrapper around expo-speech-recognition that gracefully no-ops when the
// native module is unavailable (e.g. Expo Go on Android, web). The hook always
// returns a stable interface so the UI does not branch.

import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";

type SpeechModule = typeof import("expo-speech-recognition");

// Lazily required so a missing native module never breaks render.
function getModule(): SpeechModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require("expo-speech-recognition");
  } catch {
    return null;
  }
}

export type SpeechState = {
  available: boolean;
  listening: boolean;
  transcript: string;
  error: string | null;
};

export function useSpeech() {
  const mod = useRef<SpeechModule | null>(null);
  if (mod.current === null) mod.current = getModule();

  const [state, setState] = useState<SpeechState>({
    available: !!mod.current && Platform.OS !== "web",
    listening: false,
    transcript: "",
    error: null,
  });

  // Subscribe to events when available.
  useEffect(() => {
    const m = mod.current;
    if (!m) return;
    const subs = [
      m.ExpoSpeechRecognitionModule.addListener("result", (e: any) => {
        const text = e?.results?.[0]?.transcript ?? "";
        if (text) setState((s) => ({ ...s, transcript: text }));
      }),
      m.ExpoSpeechRecognitionModule.addListener("error", (e: any) => {
        setState((s) => ({
          ...s,
          listening: false,
          error: e?.error ?? "Speech recognition failed",
        }));
      }),
      m.ExpoSpeechRecognitionModule.addListener("end", () => {
        setState((s) => ({ ...s, listening: false }));
      }),
    ];
    return () => {
      subs.forEach((sub) => sub?.remove?.());
    };
  }, []);

  const start = useCallback(async () => {
    const m = mod.current;
    if (!m) {
      setState((s) => ({
        ...s,
        error: "Voice not available on this device. Type your memory below.",
      }));
      return;
    }
    try {
      const perm = await m.ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!perm.granted) {
        setState((s) => ({
          ...s,
          error: "Microphone permission denied",
        }));
        return;
      }
      setState({ available: true, listening: true, transcript: "", error: null });
      m.ExpoSpeechRecognitionModule.start({
        lang: "en-US",
        interimResults: true,
        continuous: false,
        requiresOnDeviceRecognition: false,
      });
    } catch (e: any) {
      setState((s) => ({
        ...s,
        listening: false,
        error: e?.message ?? "Could not start voice",
      }));
    }
  }, []);

  const stop = useCallback(() => {
    const m = mod.current;
    if (!m) return;
    try {
      m.ExpoSpeechRecognitionModule.stop();
    } catch {
      // ignore
    }
    setState((s) => ({ ...s, listening: false }));
  }, []);

  const reset = useCallback(() => {
    setState((s) => ({ ...s, transcript: "", error: null }));
  }, []);

  return { ...state, start, stop, reset };
}
