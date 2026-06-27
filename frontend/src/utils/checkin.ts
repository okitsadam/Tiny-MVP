// Determines which memories are "stale" enough to surface in the weekly
// check-in banner, and persists the user's "Maybe later" dismissal so the
// banner doesn't pester them more than once a day.

import AsyncStorage from "@react-native-async-storage/async-storage";

import { isArchived, type Memory } from "@/src/utils/memories";

const DISMISS_KEY = "wdip_checkin_dismissed_v1";
const STALE_DAYS = 7;
const MAX_BANNER_ITEMS = 3;

function daysSince(iso: string): number {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return 0;
  return Math.floor((Date.now() - then) / 86_400_000);
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

export function getStaleMemories(memories: Memory[]): Memory[] {
  return memories
    .filter((m) => !isArchived(m) && daysSince(m.savedAt) >= STALE_DAYS)
    .sort((a, b) => new Date(a.savedAt).getTime() - new Date(b.savedAt).getTime())
    .slice(0, MAX_BANNER_ITEMS);
}

export async function isDismissedToday(): Promise<boolean> {
  const raw = await AsyncStorage.getItem(DISMISS_KEY);
  return raw === todayKey();
}

export async function dismissForToday(): Promise<void> {
  await AsyncStorage.setItem(DISMISS_KEY, todayKey());
}

export function daysSinceSaved(m: Memory): number {
  return daysSince(m.savedAt);
}
