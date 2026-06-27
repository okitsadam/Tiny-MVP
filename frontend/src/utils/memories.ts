// Storage layer for memory records. Persists to AsyncStorage under the key
// `wdip_records_v1` (kept to match the original spec for forward portability).

import AsyncStorage from "@react-native-async-storage/async-storage";

import type { CategoryId } from "@/src/constants/categories";

export const STORAGE_KEY = "wdip_records_v1";

export type HistoryEntry = {
  location: string;
  replacedAt: string; // ISO 8601 — when this location stopped being current
};

export type Memory = {
  id: string;
  object: string;
  location: string;
  category: CategoryId;
  note: string; // original transcript
  savedAt: string; // ISO 8601
  archivedAt?: string | null; // ISO 8601 when user tapped "Found it?"
  history?: HistoryEntry[]; // previous locations, newest-first, capped at MAX_HISTORY
};

const MAX_HISTORY = 5;

function makeId(): string {
  // Crypto-free UUID-ish — fine for a single-device local store.
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function loadAll(): Promise<Memory[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isMemory);
  } catch {
    return [];
  }
}

export async function saveAll(memories: Memory[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(memories));
}

export async function addMemory(
  input: Omit<Memory, "id" | "savedAt">,
): Promise<Memory> {
  const all = await loadAll();
  const m: Memory = { ...input, id: makeId(), savedAt: new Date().toISOString() };
  await saveAll([m, ...all]);
  return m;
}

// "I put my keys on the dresser" → later "I put my keys on the kitchen counter"
// should not create two memories — it should relocate the existing one and
// archive the prior location into history. We match by object name only
// (case-insensitive, trimmed) and only consider non-archived entries.
export async function addOrRelocateMemory(
  input: Omit<Memory, "id" | "savedAt">,
): Promise<{ memory: Memory; relocated: boolean; previousLocation: string | null }> {
  const all = await loadAll();
  const key = input.object.trim().toLowerCase();
  const existingIdx = key
    ? all.findIndex((m) => !isArchived(m) && m.object.trim().toLowerCase() === key)
    : -1;

  if (existingIdx === -1) {
    const m = await addMemory(input);
    return { memory: m, relocated: false, previousLocation: null };
  }

  const prior = all[existingIdx];
  // If the location is unchanged this is a no-op relocation — refresh the
  // note/category/savedAt but don't pollute history with a duplicate entry.
  const sameLocation = prior.location.trim() === input.location.trim();
  const newHistory: HistoryEntry[] = sameLocation
    ? (prior.history ?? [])
    : [
        { location: prior.location, replacedAt: new Date().toISOString() },
        ...(prior.history ?? []),
      ].slice(0, MAX_HISTORY);

  const updated: Memory = {
    ...prior,
    object: input.object,
    location: input.location,
    category: input.category,
    note: input.note,
    savedAt: new Date().toISOString(),
    history: newHistory,
  };
  all[existingIdx] = updated;
  // Move to top of list so the just-touched memory is the freshest.
  const reordered = [updated, ...all.filter((_, i) => i !== existingIdx)];
  await saveAll(reordered);
  return {
    memory: updated,
    relocated: !sameLocation,
    previousLocation: sameLocation ? null : prior.location,
  };
}

export async function updateMemory(
  id: string,
  patch: Partial<Omit<Memory, "id" | "savedAt">>,
): Promise<Memory | null> {
  const all = await loadAll();
  const idx = all.findIndex((m) => m.id === id);
  if (idx === -1) return null;
  const merged: Memory = { ...all[idx], ...patch };
  all[idx] = merged;
  await saveAll(all);
  return merged;
}

export async function deleteMemory(id: string): Promise<void> {
  const all = await loadAll();
  await saveAll(all.filter((m) => m.id !== id));
}

// "Found it?" — archive instead of delete so users can audit / undo.
export async function archiveMemory(id: string): Promise<Memory | null> {
  return updateMemory(id, { archivedAt: new Date().toISOString() });
}

export async function unarchiveMemory(id: string): Promise<Memory | null> {
  return updateMemory(id, { archivedAt: null });
}

export function isArchived(m: Memory): boolean {
  return typeof m.archivedAt === "string" && m.archivedAt.length > 0;
}

export function searchMemories(memories: Memory[], query: string): Memory[] {
  const q = query.trim().toLowerCase();
  if (!q) return memories;
  // Tokenize the query so "where's my passport" still matches "passport".
  const tokens = q
    .replace(/[^a-z0-9'\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
  if (tokens.length === 0) return memories;
  return memories.filter((m) => {
    const haystack = [m.object, m.location, m.category, m.note]
      .join(" ")
      .toLowerCase();
    return tokens.some((t) => haystack.includes(t));
  });
}

const STOPWORDS = new Set([
  "where", "is", "my", "the", "a", "an", "i", "did", "do", "put", "are",
  "find", "look", "for", "wheres", "whats", "what", "of",
]);

function isMemory(x: unknown): x is Memory {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  if (
    typeof o.id !== "string" ||
    typeof o.object !== "string" ||
    typeof o.location !== "string" ||
    typeof o.category !== "string" ||
    typeof o.note !== "string" ||
    typeof o.savedAt !== "string"
  ) {
    return false;
  }
  // history is optional; tolerate older imports without it
  if (o.history !== undefined && !Array.isArray(o.history)) return false;
  return true;
}
