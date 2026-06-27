# Tiny MVP — Memory Vault Pal

A voice-first mobile app (Expo / React Native) for remembering where you put physical objects, with a self-cleaning archive so the inbox actually stays trustworthy.

## Brand
- **App name**: Tiny MVP
- **Tagline**: Memory Vault Pal · know where you put it.

## Core experience
- Tap **Start Talking** → mic opens → speak: "I put my passport in the top drawer under the blue folder."
- Live transcript appears (editable). Tap **Save Memory**.
- Parser extracts `object`, `location`, and guesses `category`. User can edit before saving.
- Home lists all active memories. Search box answers "Where's my passport?" with a best-match answer card.
- **Found it?** When you actually retrieve an item, tap the green checkmark on the card (or swipe left on touch). The memory moves to the **Found things** archive — not deleted, so you can audit / restore.
- Edit / delete any memory. Filter by category. Export & import as JSON.

## Tech
- Expo SDK 54, expo-router (stack), TypeScript
- Storage: AsyncStorage under key `wdip_records_v1`
- Voice: `expo-speech-recognition` (gracefully falls back to typed input)
- Swipe gestures: `react-native-gesture-handler/ReanimatedSwipeable`
- Export/Import: `expo-file-system` + `expo-sharing` + `expo-document-picker`
- No backend; no auth

## Features
1. Voice + typed memory capture (Start Talking sheet)
2. Natural-language parser (object / location / category guess)
3. Editable transcript with confidence-aware "let user edit before save"
4. 8-category taxonomy + horizontal chip filter
5. Search across object, location, category, note (tokenized, stopword-aware)
6. Memory cards with object / location / category / date / note
7. **Found it** action (checkmark + swipe) → archives instead of deleting
8. **Found things** archive page with Restore action
9. **Quick check-in** in-app banner: surfaces up to 3 memories older than 7 days on home so users can mark them Found in one tap. Dismissable for the day; reappears next day if items are still stale.
10. **Locator history**: re-saving the same object name (case-insensitive) auto-relocates the existing memory instead of duplicating it. The prior location moves to a strike-through "Previously" list on the card (capped at last 5). Edits via the edit sheet are corrections — they do NOT add to history.
11. Edit any memory in a bottom sheet
12. Export memories to JSON — preserves `history` + `archivedAt` (share sheet / browser download)
13. Import memories from JSON — restores `history` + `archivedAt` (id-based merge)
14. Empty / "no results" / archive-empty states; success/warning toasts

## Data model
```ts
type HistoryEntry = { location: string; replacedAt: string /* ISO */ };

type Memory = {
  id: string;
  object: string;
  location: string;          // current location
  category: CategoryId;
  note: string;
  savedAt: string;           // ISO
  archivedAt?: string | null; // ISO, set when user taps "Found it"
  history?: HistoryEntry[];   // newest-first, capped at 5
};
```
