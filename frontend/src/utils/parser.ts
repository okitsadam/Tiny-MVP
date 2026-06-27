// Lightweight natural-language parser for "I put X in Y" style phrases.
// We do not try to be clever — we strip common verb/pronoun lead-ins, then
// split on the first locative preposition. The caller is expected to let the
// user edit both fields before saving.

import { guessCategory, type CategoryId } from "@/src/constants/categories";

export type ParseResult = {
  object: string;
  location: string;
  category: CategoryId;
  confident: boolean;
};

// Prepositions are searched in priority order so multi-word ones win first.
const PREPOSITIONS = [
  "next to",
  "on top of",
  "in front of",
  "underneath",
  "inside of",
  "inside",
  "behind",
  "above",
  "below",
  "beside",
  "under",
  "near",
  "into",
  "onto",
  "in",
  "on",
  "at",
  "by",
];

// Leading verb / filler phrases to strip from the start of the utterance.
const LEAD_INS = [
  "i am going to put",
  "i'm going to put",
  "i am putting",
  "i'm putting",
  "i will put",
  "i'll put",
  "i just put",
  "i have put",
  "i've put",
  "i put",
  "putting",
  "save",
  "store",
  "place",
  "stash",
  "left",
  "i left",
  "i stored",
  "i stashed",
  "i placed",
  "remember",
  "note that",
];

// Articles/possessives to remove from the front of the object phrase.
const OBJECT_PREFIXES = ["my ", "the ", "a ", "an ", "these ", "this ", "those ", "that "];

function normalize(input: string): string {
  return input
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.,!?;:]+$/g, "")
    .toLowerCase();
}

function stripLeadIns(s: string): string {
  for (const lead of LEAD_INS) {
    if (s.startsWith(lead + " ")) return s.slice(lead.length + 1).trim();
  }
  return s;
}

function stripObjectPrefix(s: string): string {
  for (const p of OBJECT_PREFIXES) {
    if (s.startsWith(p)) return s.slice(p.length);
  }
  return s;
}

// "tax form is in the black folder" -> { object: "tax form", location: "in the black folder" }
function splitOnIsPattern(s: string): { object: string; location: string } | null {
  // matches "<obj> is/are in/on/at/under/inside <loc>"
  const re = new RegExp(`^(.+?)\\s+(?:is|are|was|were)\\s+(${PREPOSITIONS.join("|")})\\s+(.+)$`);
  const m = s.match(re);
  if (!m) return null;
  return { object: m[1].trim(), location: `${m[2]} ${m[3]}`.trim() };
}

function splitOnFirstPreposition(s: string): { object: string; location: string } | null {
  // find the earliest preposition that appears as a separate word
  let bestIdx = -1;
  let bestPrep = "";
  for (const prep of PREPOSITIONS) {
    const re = new RegExp(`\\b${prep}\\b`);
    const m = s.match(re);
    if (!m || m.index === undefined) continue;
    if (bestIdx === -1 || m.index < bestIdx || (m.index === bestIdx && prep.length > bestPrep.length)) {
      bestIdx = m.index;
      bestPrep = prep;
    }
  }
  if (bestIdx <= 0) return null;
  const object = s.slice(0, bestIdx).trim();
  const rest = s.slice(bestIdx).trim();
  return { object, location: rest };
}

function titleCase(s: string): string {
  return s
    .split(" ")
    .map((w) => (w.length ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

export function parseMemory(raw: string): ParseResult {
  const original = raw.trim();
  if (!original) {
    return { object: "", location: "", category: "other", confident: false };
  }

  let working = normalize(original);
  working = stripLeadIns(working);

  // Try "<obj> is in <loc>" first (handles "my tax form is in the black folder")
  let split = splitOnIsPattern(working);
  if (!split) split = splitOnFirstPreposition(working);

  if (!split) {
    return {
      object: titleCase(stripObjectPrefix(working)),
      location: "",
      category: guessCategory(working),
      confident: false,
    };
  }

  const object = stripObjectPrefix(split.object).trim();
  const location = split.location.trim();
  const category = guessCategory(`${object} ${location}`);

  return {
    object: titleCase(object),
    location,
    category,
    // Confident if we found both halves and the object isn't suspiciously long.
    confident: object.length > 0 && location.length > 0 && object.length < 60,
  };
}
