# Where Did I Put That?

A voice-first mobile app (Expo / React Native) for remembering where you put physical objects.

## Core experience
- Tap **Start Talking** → mic opens → user speaks: "I put my passport in the top drawer under the blue folder."
- Live transcript appears (editable). User taps **Save Memory**.
- Parser extracts `object`, `location`, and guesses `category`. User can edit before saving.
- Home shows all saved memories. Search box answers "Where's my passport?" and shows best match.
- Edit / delete any memory. Filter by category. Export & import as JSON.

## Tech
- Expo SDK 54, expo-router (stack), TypeScript
- Storage: AsyncStorage under key `wdip_records_v1`
- Voice: `expo-speech-recognition` (gracefully falls back to typed input)
- Export/Import: `expo-file-system` + `expo-sharing` + `expo-document-picker`
- No backend; no auth

## Features
1. Voice + typed memory capture
2. Natural-language parser (object / location / category guess)
3. Editable transcript
4. 8-category taxonomy + chip filter
5. Search across object, location, category, note (tokenized, stopword-aware)
6. Memory cards with object / location / category / date / note / delete
7. Edit any memory in a bottom sheet
8. Export memories to JSON (share sheet / browser download)
9. Import memories from JSON (id-based merge)
10. Empty state, search "no results" state, error toasts
