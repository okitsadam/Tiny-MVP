// "Hot spots" — the user's most-frequently-used locations. Aggregated from
// the current location of every memory (including archived) plus every entry
// in each memory's history, so power users get smarter suggestions as the
// vault grows. No AI cost; pure frequency.

import type { Memory } from "@/src/utils/memories";

const MIN_OCCURRENCES = 2;
const MIN_CHARS = 4;
const MAX_RESULTS = 5;

export type HotSpot = {
  label: string; // display-cased version (the most recently used casing wins)
  value: string; // the full location string to fill in (same as label)
  count: number;
};

// Normalize for grouping. We lowercase + collapse whitespace and trim
// trailing punctuation, but keep the original casing for display.
function normKey(s: string): string {
  return s.trim().replace(/\s+/g, " ").replace(/[.,;:!?]+$/g, "").toLowerCase();
}

// Strip the obvious leading preposition + article so chips read tighter.
// "in the top drawer" -> "top drawer". The actual stored value is kept
// intact when the user taps the chip.
const LEAD_RE = /^(in|on|at|under|inside|behind|by|near|into|onto|underneath|above|below|beside|next to|on top of|in front of)\s+(the|a|an)\s+/i;
const LEAD_PREP_ONLY_RE = /^(in|on|at|under|inside|behind|by|near|into|onto|underneath|above|below|beside|next to|on top of|in front of)\s+/i;

function shortLabel(s: string): string {
  let trimmed = s.trim();
  trimmed = trimmed.replace(LEAD_RE, "");
  if (trimmed === s.trim()) trimmed = trimmed.replace(LEAD_PREP_ONLY_RE, "");
  return trimmed;
}

export function getHotSpots(memories: Memory[]): HotSpot[] {
  // Walk every location reference. We weight the current location of an
  // active memory higher than history entries so a place you JUST used still
  // shows up early even with few repeats.
  const buckets = new Map<string, { display: string; count: number; lastSeen: number }>();

  function bump(rawLocation: string, weight: number, ts: number) {
    const cleaned = rawLocation.trim();
    if (cleaned.length < MIN_CHARS) return;
    const key = normKey(cleaned);
    if (!key) return;
    const cur = buckets.get(key);
    if (cur) {
      cur.count += weight;
      if (ts > cur.lastSeen) {
        cur.lastSeen = ts;
        cur.display = cleaned; // prefer the most recent casing
      }
    } else {
      buckets.set(key, { display: cleaned, count: weight, lastSeen: ts });
    }
  }

  for (const m of memories) {
    const savedMs = new Date(m.savedAt).getTime() || 0;
    if (m.location) bump(m.location, 2, savedMs);
    if (m.history) {
      for (const h of m.history) {
        const hMs = new Date(h.replacedAt).getTime() || 0;
        bump(h.location, 1, hMs);
      }
    }
  }

  const sorted = [...buckets.entries()]
    .filter(([, v]) => v.count >= MIN_OCCURRENCES)
    .sort((a, b) => {
      // higher count first; then most recently used
      if (b[1].count !== a[1].count) return b[1].count - a[1].count;
      return b[1].lastSeen - a[1].lastSeen;
    })
    .slice(0, MAX_RESULTS);

  return sorted.map(([, v]) => ({
    label: shortLabel(v.display),
    value: v.display,
    count: v.count,
  }));
}
