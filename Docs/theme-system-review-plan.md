# Plan: Theme System Review and Motion Unification + AGENTS.md Update

Scope agreed upon via the questions:
1. **Verification + cleanup + behavioral fixes** (including persisting the theme choice across sessions).
2. **Actually modify AGENTS.md** to reflect reality.
3. Store the theme via **`@react-native-async-storage/async-storage`** (new library → Ask First action).
4. Unify haptics: **`motion.ts` as the single source** (per DI line 737 + table 7.6), and delete `src/lib/haptics.ts`.

Sources of truth: `Docs/Serendy_Design_Identity_EN_v1_0.md` (7.3–7.6, 12), the official Reanimated/RNGH documentation via the installed types (`reanimated@4.7.1`, `gesture-handler@3.3.0`, `worklets@0.13.3`), and `AGENTS.md`.

> **Implementation status:** ✅ The five gaps are **implemented** in the code (updated 2026-12-19): `src/lib/haptics.ts` was deleted and haptics were unified under `haptic` (`src/theme/motion.ts`), the theme choice is now persisted via `AsyncStorage`, `ProductVisual` uses `motion.placeholderFade.duration`, `useMotion()` is used in Discover, and `AGENTS.md` mentions `motion.ts` and the motion/haptics policy. §2 below carries the updated verdict, and the remaining sections are kept as a record of the plan.

---

## 1. Summary

The theme system is **structurally sound**: no HEX outside `tokens.ts`, `useColorScheme` is confined to `ThemeProvider`, `dark-first` + Navigation/SystemUI/StatusBar syncing is correct, and `Lime` is disciplined. However, the review revealed **five gaps**: (1) two separate haptic modules, one of which violates DI table 7.6, (2) the theme choice is not persisted, (3) `ProductVisual` hardcodes a 200 duration while the `motion.placeholderFade` token exists for the same purpose, (4) `useMotion()` defined in DI 7.5 is unused, (5) `AGENTS.md` does not mention `motion.ts` or the motion/haptics policy. The plan addresses all five along with updating `AGENTS.md` — **and all have been implemented** (see the updated verdict in §2).

---

## 2. Audit Results (pre-implementation state, with updated verdict)

| # | Finding | Evidence | Verdict |
|---|---|---|---|
| 1 | No HEX outside `tokens.ts` | grep on `src`: all `#RRGGBB` inside [tokens.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/tokens.ts) only (+ comments) | ✅ Sound |
| 2 | `useColorScheme` confined to the provider | [ThemeProvider.tsx#L41](file:///c:/Users/ameer/Desktop/Serendy/src/theme/ThemeProvider.tsx#L41) only | ✅ Sound |
| 3 | dark-first theme resolution + Navigation/SystemUI/StatusBar sync | [ThemeProvider.tsx#L44-L62](file:///c:/Users/ameer/Desktop/Serendy/src/theme/ThemeProvider.tsx#L44-L62), [_layout.tsx#L60-L88](file:///c:/Users/ameer/Desktop/Serendy/src/app/_layout.tsx#L60-L88) | ✅ Sound |
| 4 | Lime disciplined + logical properties | [SerendyTabButton.tsx#L42-L44](file:///c:/Users/ameer/Desktop/Serendy/src/components/navigation/SerendyTabButton.tsx#L42-L44), `start`/`end` in buttons | ✅ Sound |
| 5 | `motion.ts` matches DI table 7.4 (press/select/small/enter/exit/sheet/screen/placeholderFade) | [motion.ts#L63-L72](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts#L63-L72) | ✅ Matches |
| 6 | ~~Two haptic modules~~ **Fixed**: `lib/haptics.ts` was deleted and haptics unified under `haptic` inside `motion.ts` (matches DI 7.6) | [motion.ts#L112-L151](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts#L112-L151) | ✅ Implemented |
| 7 | **Theme choice persisted** in `AsyncStorage` (key `serendy.theme.mode`) with a hydration gate that prevents theme flash | [ThemeProvider.tsx#L32-L113](file:///c:/Users/ameer/Desktop/Serendy/src/theme/ThemeProvider.tsx#L32-L113) | ✅ Implemented |
| 8 | `ProductVisual` uses the motion token `motion.placeholderFade.duration` instead of the literal `200` | [ProductVisual.tsx#L54](file:///c:/Users/ameer/Desktop/Serendy/src/components/ProductVisual.tsx#L54), [motion.ts#L71](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts#L71) | ✅ Implemented |
| 9 | `useMotion()` used in Discover for the Reduce Motion policy | [DiscoverView.tsx#L194](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx#L194), [motion.ts#L100-L104](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts#L100-L104) | ✅ Implemented |
| 10 | `AGENTS.md` mentions `motion.ts` and the motion/haptics policy (DI 7.4–7.6) and theme persistence | [AGENTS.md](file:///c:/Users/ameer/Desktop/Serendy/AGENTS.md) | ✅ Implemented |
| 11 | `limeDim`/`focusRing` tokens unused but defined in DI (lines 132/158/679/681) | [tokens.ts#L27-L29](file:///c:/Users/ameer/Desktop/Serendy/src/theme/tokens.ts#L27-L29) | ✅ Reserved — left as-is |
| 12 | DI line 387 mentions "Discover card action layout at the end of motion.ts" which **does not exist** | [motion.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts) ends at line 139 | ⚠️ Documented gap (addressed by documenting reality) |

---

## 3. Proposed Changes

### 3.1 Unify haptics in `motion.ts` and delete `lib/haptics.ts`
**Why:** DI 7.6 defines the haptics table, and DI (line 737) places haptics inside `motion.ts`. The `lib/haptics.ts` module violates the table (`Context_Click` instead of `Toggle_On/Off`, and `Warning` instead of `Error`).

**How:**
1. In [motion.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts#L112-L138): add a web guard inside each haptic function (same behavior as `lib/haptics.ts`) to preserve web safety, since `Platform.OS === 'web'` currently falls through to the iOS branch:
   ```ts
   const web = Platform.OS === 'web';
   const safe = (p: Promise<void>) => p.catch(() => {});
   const run = (fn: () => Promise<void>): Promise<void> => (web ? Promise.resolve() : safe(fn()));
   export const haptic = {
     save: (saved: boolean) => run(() => android ? Haptics.performAndroidHapticsAsync(saved ? Haptics.AndroidHaptics.Toggle_On : Haptics.AndroidHaptics.Toggle_Off) : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
     select: () => run(() => Haptics.selectionAsync()),
     error: () => run(() => android ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Reject) : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
     record: (starting: boolean) => run(() => android ? Haptics.performAndroidHapticsAsync(starting ? Haptics.AndroidHaptics.Gesture_Start : Haptics.AndroidHaptics.Gesture_End) : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
   };
   ```
   (The values remain matching DI table 7.6 verbatim.)
2. Redirect the four consumers from `@/lib/haptics` to `haptic` from `@/theme`:

   | File | Line | Before | After |
   |---|---|---|---|
   | [demoCatalogStore.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/catalog/model/demoCatalogStore.tsx#L143) | 143 | `void triggerLightHaptic();` | `void haptic.save(saved);` |
   | [useDiscoverViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/viewmodel/useDiscoverViewModel.ts#L175) | 175 | `void triggerErrorHaptic();` | `void haptic.error();` |
   | [useProductDetailViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/viewmodel/useProductDetailViewModel.ts#L144) | 144 | `void triggerErrorHaptic();` | `void haptic.error();` |
   | [useVoiceViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/voice/viewmodel/useVoiceViewModel.ts#L37) | 37 | `void triggerLightHaptic();` | `void haptic.record(status !== 'recording');` |
   | [useVoiceViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/voice/viewmodel/useVoiceViewModel.ts#L56) | 56 | `void triggerErrorHaptic();` | `void haptic.error();` |

   With imports updated to `import { haptic } from '@/theme';`.
3. Delete `src/lib/haptics.ts`.

**Note:** `haptic.save` exists and `haptic.select` is available for future Chip selection; do not add new calls outside DI 7.6.

### 3.2 Persist the theme choice across sessions
**Why:** the current choice is lost on restart → a "disconnected" feel.

**How:**
1. Install the dependency (Ask First): `npx expo install @react-native-async-storage/async-storage` then `npx expo-doctor`.
2. In [ThemeProvider.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/theme/ThemeProvider.tsx):
   - Constant `const THEME_MODE_KEY = 'serendy.theme.mode';` and a list of valid values `['system','dark','light']`.
   - `const [hydrated, setHydrated] = useState(false);`
   - `useEffect` on mount: `AsyncStorage.getItem(key)` → if the value is valid, call `setModeState` → `setHydrated(true)` (with `.catch` that ignores the error and sets `hydrated`).
   - In `setMode`: `setModeState(next)` then `AsyncStorage.setItem(key, next).catch(()=>{})`.
   - **Hydration gate:** do not return `children` before `hydrated` (return `null`) to prevent a wrong-theme flash, because `SplashScreen.hideAsync()` is only called after `RootNavigator` mounts [(_layout.tsx#L40)](file:///c:/Users/ameer/Desktop/Serendy/src/app/_layout.tsx#L40) — so the dark splash screen remains visible until the value is ready.
3. No change to `app.json` (`userInterfaceStyle: "automatic"` and `backgroundColor: "#000000"` remain).

### 3.3 Adopt the missing motion tokens
1. [ProductVisual.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/components/ProductVisual.tsx#L54): replace `transition={200}` with `transition={motion.placeholderFade.duration}` along with `import { motion } from '@/theme';`.
2. [DiscoverView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx#L194): replace the direct `useReducedMotion()` with `const { reduced } = useMotion();` from `@/theme` (gives the same value + activates the API defined in DI 7.5), and remove `useReducedMotion` from the reanimated import if no longer used.

### 3.4 Update `AGENTS.md`
**Why:** the current section only mentions `tokens.ts` + `ThemeProvider.tsx`, and lacks a motion/haptics policy, which allows deviations like the ones the review uncovered.

Textual edits (precise replacements):
1. The `src/theme/` line — replace:
   > `**src/theme/:** tokens.ts (palette, spacing, radii, typography, toNavigationTheme) + ThemeProvider.tsx (...)`

   with:
   > `**src/theme/:** tokens.ts (palette, spacing, radii, touch targets, typography, scrim, imageChrome, toNavigationTheme) + motion.ts (duration, easing, spring, motion, gesture tokens + haptic + useMotion) + ThemeProvider.tsx (...) synced with React Navigation & expo-system-ui. Motion values and haptics come from here — never re-declare them in screens.`
2. The `src/lib/` line — add `layout (useIsWideWeb)` to the current list.
3. New item after "Theme tokens only":
   > `**Motion & haptics (DI 7.4–7.6):** Animate transform/opacity only, on the UI thread via Reanimated, using @/theme motion tokens (duration, easing, spring, motion, gesture) — no hardcoded durations or curves. Respect Reduce Motion: fade only, ≤ 150 ms, no parallax/shimmer/visual shake (use useReducedMotion or useMotion()); leave Reanimated's default ReduceMotion.System in place. Fire haptics only through haptic from @/theme (Save/Unsave, Chip select, Voice start/stop, errors) — never on every tap or swipe, and never as the sole carrier of information (DI 7.6).`
4. In the "Theme tokens only" item — add the sentence:
   > `AppThemeProvider is dark-first and persists the user's System/Dark/Light choice (AsyncStorage); use useThemeController().setMode for changes.`

### 3.5 (Optional — separate optional) Local threshold tokens in DiscoverView
Convert the local numeric constants (`SWIPE_UP_THRESHOLD=-90`, `SWIPE_DOWN_THRESHOLD=90`, `ENTRY_OFFSET=28`, `HINT_BOB=6`) into `gesture.*` tokens / the like in `motion.ts` to unify them with `dismissVelocity`. **Implemented only if desired**; nothing breaks if left as-is.

---

## 4. Assumptions and Decisions
- **`@react-native-async-storage/async-storage`**: an option compatible with mobile and web (our app targets `react-native-web`). It supersedes any uninstalled option.
- **Haptics in `motion.ts`**: per DI line 737 (haptics within motion.ts) and table 7.6; `lib/haptics.ts` is deleted and not replaced.
- **Flash**: handled by the hydration gate (render `null` before `hydrated`) — the splash screen in `app.json` is not touched.
- **`Docs/` is read-only**: we will not modify it. The gap in DI line 387 (Discover card layout) is **not addressed by adding fabricated code**, but by documenting reality in `AGENTS.md`: the Discover card motion lives as worklets inside `DiscoverView.tsx`, and `motion.ts` holds the tokens only.
- **`limeDim`/`focusRing` tokens**: reserved and defined in DI → left without deletion.
- **No change** to `tokens.ts` (colors), nor to `app.json`, nor to `_layout.tsx`.

## 5. Out of Scope / Deferred (documented only)
- Skeleton shimmer (`shimmer` 1.2–1.5s) is mentioned in DI 7.4 and there is no token/implementation for it; **deferred** (no animated Skeleton in MVP).
- Item 3.5 is optional.

## 6. Verification Steps
1. Install: `npx expo install @react-native-async-storage/async-storage` then `npx expo-doctor`.
2. `npx expo lint` → zero new errors/warnings.
3. `npx tsc --noEmit` → exit 0.
4. Static check: confirm no remaining imports of `@/lib/haptics`, and no remaining `useColorScheme` outside `ThemeProvider`.
5. Manual: change the theme in Settings → kill the app and reopen it → the choice should remain without a theme flash.
6. Manual: verify haptics on save (Toggle_On), voice (Gesture_Start/End), and error (Reject/Error).

> Environment note: `npx`/`git` are not in PATH in our PowerShell. Run the binaries directly, e.g.:
> `& "C:\Program Files\nodejs\node.exe" ".\node_modules\typescript\bin\tsc" --noEmit`
> `& "C:\Program Files\nodejs\node.exe" ".\node_modules\eslint\bin\eslint.js" "src"`
> To install: `& "C:\Program Files\nodejs\npm.cmd" install @react-native-async-storage/async-storage` (or `npx expo install` via the `npx.cmd` path).

## 7. Affected Files Table

| File | Change Type |
|---|---|
| [src/theme/motion.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts) | Web guard for haptics (no change to DI 7.6 values) |
| [src/lib/haptics.ts](file:///c:/Users/ameer/Desktop/Serendy/src/lib/haptics.ts) | **Delete** |
| [src/features/catalog/model/demoCatalogStore.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/catalog/model/demoCatalogStore.tsx) | `haptic.save(saved)` |
| [src/features/discover/viewmodel/useDiscoverViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/viewmodel/useDiscoverViewModel.ts) | `haptic.error()` |
| [src/features/product/viewmodel/useProductDetailViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/viewmodel/useProductDetailViewModel.ts) | `haptic.error()` |
| [src/features/voice/viewmodel/useVoiceViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/voice/viewmodel/useVoiceViewModel.ts) | `haptic.record(...)` + `haptic.error()` |
| [src/theme/ThemeProvider.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/theme/ThemeProvider.tsx) | Theme persistence + hydration gate |
| [src/components/ProductVisual.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/components/ProductVisual.tsx) | `motion.placeholderFade.duration` |
| [src/features/discover/view/DiscoverView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx) | `useMotion()` instead of direct `useReducedMotion` |
| [package.json](file:///c:/Users/ameer/Desktop/Serendy/package.json) | New dependency: `@react-native-async-storage/async-storage` |
| [AGENTS.md](file:///c:/Users/ameer/Desktop/Serendy/AGENTS.md) | Add `motion.ts` + motion/haptics policy + theme persistence |
| `src/theme/tokens.ts` / `app.json` / `Docs/*` | **No change** |
