// Storage layer for memory records. Persists to AsyncStorage under the key
// `wdip_records_v1` (kept to match the original spec for forward portability).

import AsyncStorage from "@react-native-async-storage/async-storage";

import type { CategoryId } from "@/src/constants/categories";

export const STORAGE_KEY = "wdip_records_v1";

export type Memory = {
  id: string;
  object: string;
  location: string;
  category: CategoryId;
  note: string; // original transcript
  savedAt: string; // ISO 8601
  archivedAt?: string | null; // ISO 8601 when user tapped "Found it?"
};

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
  return (
    typeof o.id === "string" &&
    typeof o.object === "string" &&
    typeof o.location === "string" &&
    typeof o.category === "string" &&
    typeof o.note === "string" &&
    typeof o.savedAt === "string"
  );
}
