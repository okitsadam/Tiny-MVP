// Category definitions for memories. Order matters — first chip is "All".

export type CategoryId =
  | "documents"
  | "tools"
  | "pet stuff"
  | "car stuff"
  | "gifts"
  | "returns"
  | "stuff I'll definitely forget"
  | "other";

export const CATEGORIES: { id: CategoryId; label: string; icon: string }[] = [
  { id: "documents", label: "Documents", icon: "document-text-outline" },
  { id: "tools", label: "Tools", icon: "construct-outline" },
  { id: "pet stuff", label: "Pet stuff", icon: "paw-outline" },
  { id: "car stuff", label: "Car stuff", icon: "car-outline" },
  { id: "gifts", label: "Gifts", icon: "gift-outline" },
  { id: "returns", label: "Returns", icon: "arrow-undo-outline" },
  { id: "stuff I'll definitely forget", label: "Will forget", icon: "help-circle-outline" },
  { id: "other", label: "Other", icon: "ellipsis-horizontal-circle-outline" },
];

export const DEFAULT_CATEGORY: CategoryId = "other";

// Lightweight keyword -> category guesser used after parsing.
const GUESS_MAP: { keywords: string[]; category: CategoryId }[] = [
  {
    keywords: [
      "passport", "tax", "form", "license", "id", "card", "deed", "title",
      "certificate", "contract", "receipt", "lease", "ssn", "social security",
      "birth", "letter", "document", "folder",
    ],
    category: "documents",
  },
  {
    keywords: [
      "screw", "screws", "drill", "hammer", "wrench", "pliers", "saw",
      "tape", "tool", "tools", "nail", "nails", "bolt", "nut", "ladder",
      "level", "bit", "battery", "charger",
    ],
    category: "tools",
  },
  {
    keywords: [
      "leash", "collar", "litter", "kibble", "dog", "cat", "treat", "treats",
      "harness", "vet", "carrier", "toy", "pet",
    ],
    category: "pet stuff",
  },
  {
    keywords: [
      "car", "keys", "key", "registration", "insurance", "jumper", "jack",
      "spare", "tire", "wiper", "oil", "tag", "plate",
    ],
    category: "car stuff",
  },
  {
    keywords: ["gift", "gifts", "present", "wrap", "wrapping", "ribbon", "card"],
    category: "gifts",
  },
  {
    keywords: ["return", "returns", "refund", "amazon", "package"],
    category: "returns",
  },
];

export function guessCategory(text: string): CategoryId {
  const lower = text.toLowerCase();
  for (const { keywords, category } of GUESS_MAP) {
    for (const k of keywords) {
      // word-boundary-ish match
      const re = new RegExp(`(^|[^a-z])${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`, "i");
      if (re.test(lower)) return category;
    }
  }
  return DEFAULT_CATEGORY;
}
