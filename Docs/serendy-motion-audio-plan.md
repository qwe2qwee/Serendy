# Plan: Motion and Audio System across Serendy

Scope (after resolving the clarification questions): **all interactive screens** for motion, and **sound effects + voice search** for audio.
Primary reference: [Serendy_Design_Identity_EN_v1_0.md](file:///c:/Users/ameer/Desktop/Serendy/Docs/Serendy_Design_Identity_EN_v1_0.md) §7 (7.1–7.11) + [AGENTS.md](file:///c:/Users/ameer/Desktop/Serendy/AGENTS.md).
Single source of truth for tokens: [motion.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts) and [tokens.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/tokens.ts).

> **Implementation status:** ⏳ Not yet implemented — awaiting approval (Plan Mode = read-only).
> **Plan version v2:** Library integration was re-verified against their official docs and community issues, and the corrections were merged (see §2.3 and §2.4).

---

## 1. Summary

The project has mature motion tokens (`duration`, `easing`, `motion`, `spring`, `gesture`, `haptic`, `useMotion`), but **only DiscoverView** actually uses them. The rest rely on:
- **Duplicated manual press feedback** in **24 sites** across **11 files** (`transform: [{ scale: pressed ? opacity.pressedScale : 1 }]`) — runs on the JS thread and triggers a re-render on every press.
- **A completely static waveform** in VoiceSheetView.
- **No audio at all**: Voice has no microphone, no sound effects, and `assets/` has not a single audio file.

Goal: unify motion with a single performance-respecting, Reduce Motion-respecting pattern, and introduce an audio layer (real recording + sound effects) in line with the Serendy identity, without breaking MVVM or bypassing tokens.

---

## 2. Analysis of the Current State (actual inspection)

### 2.1 Sites of manual press feedback (24 sites / 11 files)
| File | Count | Inside FlashList? |
|---|---|---|
| [DiscoverView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx) | 9 | No (single card) — including the conditional `pressed && canGoPrevious` |
| [SavedView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/saved/view/SavedView.tsx) | 3 | **Yes** — inside the recycled `renderItem` |
| [AssistantView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/assistant/view/AssistantView.tsx) | 2 | No (ScrollView + composer) |
| [VoiceSheetView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/voice/view/VoiceSheetView.tsx) | 2 | No — including a color change on press |
| [SettingsView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/settings/view/SettingsView.tsx) | 2 | No |
| [AppErrorFallbackView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/components/AppErrorFallbackView.tsx) | 1 | No |
| [SerendyTabButton.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/components/navigation/SerendyTabButton.tsx) | 1 | No (inside `TabTrigger asChild`) |
| [SerendyTabBar.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/components/navigation/SerendyTabBar.tsx) | 1 | No |
| [SearchView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx) | 1 | No |
| [FeedbackSheetView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/feedback/view/FeedbackSheetView.tsx) | 1 | No |
| [ProductDetailView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/view/ProductDetailView.tsx) | 1 | No — conditional `pressed && canVisitStore` |

### 2.2 Facts from the code
- `opacity.pressedScale = 0.97` exists in [tokens.ts#L67](file:///c:/Users/ameer/Desktop/Serendy/src/theme/tokens.ts#L67) and matches the DI 7.4 comment "scale to 0.97" in [motion.ts#L64](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts#L64) → **we do not add a token.**
- `useMotion().ms` is exported in [motion.ts#L100-L104](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts#L100-L104) but has **no calls anywhere in `src/`**.
- Reanimated **4.7.1** is used only in DiscoverView; there is no `AnimatedPressable` in [src/components](file:///c:/Users/ameer/Desktop/Serendy/src/components).
- **Neither `expo-audio` nor `expo-av`** is in [package.json](file:///c:/Users/ameer/Desktop/Serendy/package.json) → a new native library (Ask First approval obtained).
- [VoiceSheetView.tsx#L146-L158](file:///c:/Users/ameer/Desktop/Serendy/src/features/voice/view/VoiceSheetView.tsx#L146-L158): `WAVEFORM_HEIGHTS` is static with no animation whatsoever.
- [VoiceSheetView.tsx#L319-L325](file:///c:/Users/ameer/Desktop/Serendy/src/features/voice/view/VoiceSheetView.tsx#L319-L325): `simChip` is 36 high with **no `hitSlop`** (violates DI 6.3).
- [SavedView.tsx#L31-L92](file:///c:/Users/ameer/Desktop/Serendy/src/features/saved/view/SavedView.tsx#L31-L92): saved cards are rendered inside FlashList's `renderItem` → **recycling hazard** for any SharedValue within it.
- No `metro.config.js`; the default `assetExts` includes `wav` and `mp3` (verified in `node_modules/metro-config/src/defaults/defaults.js`) → `require('@/assets/sfx/*.wav')` works with no config change.

### 2.3 Library integration — verified against the official docs
**Reanimated 4.x (Accessibility / Layout animations / Performance):**
- The default for all animations is `ReduceMotion.System`. When enabled: `withSpring/withTiming` return `toValue` immediately, `withDelay` becomes instant, **`withRepeat` (infinite/even with reverse) does not start**, and `withSequence` runs only the parts that were not disabled.
- **Enter/exit animations (Layout Animations):** when Reduce Motion is enabled they **jump to their end immediately (with no fade), and the exit is dropped** → conflicts with DI 7.5 ("fade ≤150ms"). The official solution (the same example in the docs): when enabled, use `FadeIn.duration(150).reduceMotion(ReduceMotion.Never)` so the fade actually runs.
- Every preset accepts `.reduceMotion(ReduceMotion)`, `.duration(ms)`, and `.withInitialValues(...)`.
- **New Architecture constraint:** `nativeID` is used internally for enter animations, so if a component has its own `nativeID`, the **enter animation does not run** (fix: put the `nativeID` on a wrapping `View`). And removing a non-animated `View` triggers exit animations for its children but does not wait for it (handled with `collapsable={false}`).
- **Performance (official recommendation):** do not exceed **100 concurrent components on low-end Android and 500 on iOS**. The docs also warn that touch-optimization properties affect touch detection for components with an animated `transform`, and recommend taking `Pressable` from RNGH in that case.

**expo-audio (~58.0.12):**
- `useAudioRecorder(RecordingPresets.HIGH_QUALITY)`, `useAudioRecorderState(recorder)` → `{ isRecording, durationMillis, canRecord }`, `AudioModule.requestRecordingPermissionsAsync()` → `{ granted }`, and `recorder.prepareToRecordAsync() / record() / stop()` with `recorder.uri` after stopping.
- `setAudioModeAsync({ playsInSilentMode, allowsRecording, shouldPlayInBackground, interruptionMode })`.
- **For a single player:** `createAudioPlayer(source)` is available directly (no Hook).
- **config plugin (CNG)** keys: `microphonePermission` (iOS NSMicrophoneUsageDescription, and `false` disables the permission), `recordAudioAndroid` (default `true`), `enableBackgroundRecording` (default `false`), `enableBackgroundPlayback` (**default `true`**, and adds a foreground service and lock-screen controls on Android).
- **Web constraint:** MediaRecorder in Chrome produces WebM without duration metadata, and options are inconsistent across browsers → real recording is **mobile-only**.

**FlashList v2 + Reanimated (official Shopify docs):**
- Rows **are recycled**, so **a shared value may carry over to an unrelated component**; it must be reset on recycling by passing a unique identifier (`item.id`) and resetting via `useEffect`.
- Layout animations require `prepareLayoutAnimationRender()` before inserting/removing an item.
- A known issue in Reanimated (#6203): animations in recycled components may not reset correctly.

### 2.4 Community lessons (analysis)
- **Press buttons:** the "plain RN `Pressable` + SharedValue + `withTiming`" pattern is the most recommended for UI-thread animation without re-render. The two alternatives — `Pressable` from RNGH and `GestureDetector` — are **slower to mount** (community measurement: ~770ms versus far less for plain RN). The Reanimated 4 CSS API alternative (`createCSSAnimatedComponent(Pressable)`) relies on `useState` for the press → **re-render on every press**, which is exactly what we want to avoid inside recycled rows.
- **Applied conclusion:** SharedValue + `withTiming` (no CSS API, and no RNGH Pressable by default).
- **Repeating enter animation in FlashList:** common and annoying → **we exclude it** (matches D4).

---

## 3. Decisions and Assumptions

- **D1 — Press:** a single `AnimatedPressable` component replaces the 24 sites, animating `scale` on the **UI thread** with no React state.
- **D2 — Token:** reuse `opacity.pressedScale` (0.97); no new token.
- **D3 — Reduce Motion:** no scale; press feedback = fade ≤150ms; the waveform is static; element enter/exit = **explicit** fade ≤150ms (we do not rely on the "immediate completion" of layout animations — §2.3).
- **D4 — The decisive exception:** **no enter/exit animations for FlashList rows** (recycling duplicates them). And every SharedValue inside a recycled cell is reset via the item identifier.
- **D5 — Audio (after clarification):** we install `expo-audio` and write the sound-effects code with specific file names, using **valid silent WAV files** (placeholders) so the bundle builds, to be replaced later with no code change.
- **D6 — Voice (after clarification):** real recording + **keeping the stub text** until the STT contract is available. **No change to any `*_v1` contract**.
- **D7 — MVVM:** audio logic in `viewmodel/`, the view stays pure. No JSX/StyleSheet in the ViewModel.
- **D8 — Web:** real recording is mobile-only; web = the demo path. Sound effects are behind a web guard.
- **D9 — plugin:** `enableBackgroundPlayback: false` (we don't need background; avoids the Android foreground service and lock-screen controls), and `enableBackgroundRecording: false`.

---

## 4. Proposed Changes

### Path (A) — Motion system

#### A1. `src/components/AnimatedPressable.tsx` (new — highest value)
**Idea:** `const AnimatedPressableBase = Animated.createAnimatedComponent(Pressable)` (the native RN `Pressable`) — to guarantee layout fidelity (no wrapping `View` that breaks `flex`/`alignSelf`/`%`). Animation via a SharedValue written from `onPressIn`/`onPressOut` (a JS write triggers a UI-thread animation — **no re-render**).

**Props:**
- All `PressableProps` (including `accessibilityRole/Label`, `hitSlop`, `disabled`, `onPress`, `onPressIn/Out`, `children`).
- `style?: StyleProp<ViewStyle>` (static) + `pressedStyle?: StyleProp<ViewStyle>` (applied only during the press — for color-change cases).
- `pressFeedback?: 'scale' | 'opacity' | 'none'` (default `'scale'`; conditionals like `canGoPrevious`/`canVisitStore` pass `'none'`).
- `scaleTo?: number` (default `opacity.pressedScale`).
- **`recycleKey?: string | number`** — when passed, resets `scale`/`opacity` to 1 in `useEffect([recycleKey])` (a FlashList requirement; matches the FlashList docs recommendation and the fix for issue #6203).
- `ref`/`forwardRef` to preserve `TabTrigger asChild`.

**Pattern:**
```ts
const scale = useSharedValue(1);
const pressAlpha = useSharedValue(1);
const reduced = useMotion().reduced;
const aStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }], opacity: pressAlpha.value }));
// onPressIn: reduced ? pressAlpha.value = withTiming(0.88, { duration: duration.short3 })
//                    : scale.value = withTiming(scaleTo, motion.press)
// onPressOut: return both values to 1 with the same token.
```
- `disabled` → `opacity.disabled` (0.5).

> **Why RN Pressable and not RNGH (official docs + community measurement):** Reanimated's recommendation to take `Pressable` from RNGH applies to cases where **`transform` shifts the touch bounds** (translate/scale-up). We have **central shrinking to 0.97** → the touch area stays ≥ the visible area, so no touches are lost; and RN Pressable is lighter to mount. (A documented fallback: RNGH `Pressable` if a touch-detection issue arises.)

**Replacement:** convert the 24 sites; and the color changes on press (such as `theme.accentFillPressed`) → `pressedStyle`. And in `SavedCard` we pass `recycleKey={item.productId}`.

#### A2. `src/features/voice/view/VoiceWaveform.tsx` (new)
- A component accepting `bars: number[]` and `active: boolean`; each bar is an `Animated.View` with `useAnimatedStyle` (scaleY) using `withRepeat(withSequence(...))` and a staggered delay.
- **Reduce Motion:** when `reduced` → **no running** (static bars) — DI 7.5 (stop repetition), and matching the official `withRepeat` behavior.
- Only 10 bars (far below the budget of 100).
- It replaces the static invocation in [VoiceSheetView.tsx#L146-L158](file:///c:/Users/ameer/Desktop/Serendy/src/features/voice/view/VoiceSheetView.tsx#L146-L158).

#### A3. Limited enter/exit (D4)
A shared `preset` is added in [motion.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts) built on the official correction (§2.3):
```ts
export function enterPreset(reduced: boolean) {
  return reduced
    ? FadeIn.duration(duration.short3).reduceMotion(ReduceMotion.Never)
    : FadeInDown.duration(motion.enter.duration).reduceMotion(ReduceMotion.System);
}
```
(and likewise `exitPreset` with `FadeOut`/`FadeOutDown` and a `motion.exit` duration, and when `reduced` → `FadeOut.duration(duration.short3).reduceMotion(ReduceMotion.Never)`).
Applied only to **non-recycled** elements:
- **Voice:** the error card enters with a fade + an 8px offset.
- **Search:** the active filter chips in `SearchListHeader` (outside the list) enter/exit.
- **Product:** the `ready` content enters with a fade + an 8px offset.
- **Saved/Search/Assistant:** the empty states — outside the FlashList.
- **Explicitly excluded:** any row inside `FlashList` (D4). If needed in the future, `prepareLayoutAnimationRender()` is used.
- `nativeID` note: we do not put `nativeID` on animated components (or on a wrapping `View`), to avoid disabling the enter animation.

#### A4. Consistency of `useMotion().ms`
- Use `ms(duration)` in the new Reduce Motion branches, and replace the two literal values `duration.short3` in the Reduce Motion branches inside [DiscoverView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx) with `ms(...)` to document the ceiling from a single source.

#### A5. Performance budget
- All animations on the UI thread with shared values; no reading a SharedValue on the JS thread.
- Concurrency limit: ≤100 (low-end Android) / ≤500 (iOS) — the waveform = 10, the press = 1/button.
- Remove the press re-renders in FlashList cells (convert `style={({pressed}) => ...}` to static + `AnimatedPressable`).

---

### Path (B) — Audio and haptics

#### B1. Installing `expo-audio` + plugin
- `npx expo install expo-audio`.
- In [app.json](file:///c:/Users/ameer/Desktop/Serendy/app.json) under `plugins`:
  ```json
  ["expo-audio", {
    "microphonePermission": "Serendy uses the microphone for voice search.",
    "recordAudioAndroid": true,
    "enableBackgroundRecording": false,
    "enableBackgroundPlayback": false
  }]
  ```
- CNG only; no manual edits to `ios/`/`android/`. The library requires a **dev client rebuild**.

#### B2. The real voice search (while keeping the stub text — D6)
**File:** [useVoiceViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/voice/viewmodel/useVoiceViewModel.ts).
- `useAudioRecorder(RecordingPresets.HIGH_QUALITY)` + `useAudioRecorderState(recorder)`.
- On start: `AudioModule.requestRecordingPermissionsAsync()` → if `!granted`: `status='permission_denied'` + `haptic.error()`.
- `setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true })` before recording, and restore the default mode afterward (we prevent an audio-config conflict with the SFX).
- Start: `prepareToRecordAsync()` then `record()` + `haptic.record(true)`; stop: `stop()` + `haptic.record(false)`.
- **Real states:** `permission_denied` (actual refusal), `cancelled` (closing the sheet while recording → stop + discard), `no_speech` (a `durationMillis` of ≈ 0.5s). `failed`/`unsupported_language`/`offline` remain via the simulation buttons (MB 5.5).
- **Text:** remains a stub (`'bag under 80'`) with a comment that it awaits the STT contract.
- **Waveform:** bar heights from `recorderState` (or metering) → `VoiceWaveform` (A2).
- **Web:** the demo path (D8 — the MediaRecorder constraint in §2.3).

#### B3. Sound effects (D5)
**New file:** `src/lib/sfx.ts`.
- A single player via `createAudioPlayer(source)` (officially available), a **web guard** + `try/catch` (never throws), and `play()` with `seekTo(0)` for replay.
- Files under `assets/sfx/`: `save-on.wav`, `save-off.wav`, `error.wav`, `send.wav`.
- **Enabling the build:** generate valid silent WAV files (a 44-byte header) with the names above via a **temporary script in `%TEMP%`**, then replace them later with real files (Metro supports `wav` by default — §2.2).
- Call sites (at a minimum, DI §7.6 — not every tap): `save-on/off` with `haptic.save`, `error` with `haptic.error`, `send` when submitting the voice search.
- **Silence:** we do not force `playsInSilentMode: true` for the effects (the mute state is respected); the recording mode is set only for recording.

#### B4. Haptics review (no expansion)
- Verify that `haptic.select()` fires **only on an actual change** (filter chips/settings toggles) — DI 7.6 + the memory lesson. No new moments without a DI clause.

#### B5. Touch-area gap (Voice)
- Add `hitSlop` to `simChip` in [VoiceSheetView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/voice/view/VoiceSheetView.tsx) (6px per side → ≥48) while preserving the appearance.

---

## 5. Risks and Mitigations
| Risk | Mitigation |
|---|---|
| A SharedValue carrying over between recycled FlashList rows | `recycleKey` in `AnimatedPressable` + reset in `useEffect` (the official FlashList recommendation) |
| Enter animations being disabled/repeated in lists | Explicitly exclude FlashList (D4) |
| Reduce Motion cancels the fade in layout animations (immediate completion) | `FadeIn/FadeOut.duration(150).reduceMotion(ReduceMotion.Never)` (§2.3) |
| Touch detection with transform | Central shrinking to 0.97 (touch area ≥ visible); fallback RNGH `Pressable` |
| `nativeID` disabling the enter animation | Put it on a wrapping `View` or not use it |
| Build failing due to missing SFX files | Valid placeholder WAV assets (D5) |
| audio mode conflict between recording and effects | Set `allowsRecording` only around recording and restore it afterward |
| Press animation repeating in a recycled cell | Decouple the press state from render via SharedValue |

---

## 6. Affected Files (summary)
| File | Change |
|---|---|
| `src/components/AnimatedPressable.tsx` | **New** — the unified press (+ `recycleKey`) |
| `src/features/voice/view/VoiceWaveform.tsx` | **New** — an animated waveform |
| `src/lib/sfx.ts` | **New** — the effects player |
| `src/theme/motion.ts` | Add `enterPreset`/`exitPreset` + docs |
| `src/features/voice/viewmodel/useVoiceViewModel.ts` | Real recording + states |
| `src/features/voice/view/VoiceSheetView.tsx` | `VoiceWaveform` + `AnimatedPressable` + `hitSlop` |
| `src/features/discover/view/DiscoverView.tsx` | 9 sites → `AnimatedPressable` + `ms()` |
| `src/features/saved/view/SavedView.tsx` | 3 → `AnimatedPressable` (+`recycleKey`) + empty enter |
| `src/features/assistant/view/AssistantView.tsx` | 2 → `AnimatedPressable` |
| `src/features/settings/view/SettingsView.tsx` | 2 → `AnimatedPressable` |
| `src/features/search/view/SearchView.tsx` | 1 → `AnimatedPressable` + filter chip enter/exit |
| `src/features/product/view/ProductDetailView.tsx` | 1 → `AnimatedPressable` + content enter |
| `src/features/feedback/view/FeedbackSheetView.tsx` | 1 → `AnimatedPressable` |
| `src/components/AppErrorFallbackView.tsx` | 1 → `AnimatedPressable` |
| `src/components/navigation/SerendyTabButton.tsx` / `SerendyTabBar.tsx` | 1+1 → `AnimatedPressable` |
| `assets/sfx/*.wav` | **New** — silent placeholders |
| `app.json` / `package.json` | The `expo-audio` plugin + the package |

---

## 7. Verification Steps
1. `npx tsc --noEmit` = **0 errors**.
2. `npx expo lint` = **0 warnings** (hooks/deps).
3. `npx expo-doctor` — `expo-audio` compatibility.
4. **A new dev client build** (not Expo Go) and testing on a real device:
   - Press: all buttons shrink to 0.97 on the UI thread smoothly (Perf Monitor), and with no re-render of the Saved cells.
   - Voice: an actual permission request, real recording, a responsive waveform, realistic `permission_denied`/`cancelled`, and stub text.
   - SFX: audible after replacing the placeholders, and not breaking if they are missing.
   - Tab navigation is intact (the `TabTrigger asChild` conversion).
   - Fast-scrolling Saved during/after pressing a card does not show a wrongly-shrunk card (the `recycleKey` test).
5. **Reduce Motion enabled:** no scale, a fade ≤150ms only, the waveform static, and element enter/exit a fade ≤150ms.
6. **A screenshot round:** `scripts/shoot.mjs` on `PORT=8090` for all surfaces/sizes/themes, and verifying there are no empty images (≥21KB).
7. **Performance:** no reading a SharedValue on the JS thread, and 60fps when dragging/pressing on low-end Android and 120Hz (DI 7.10).

---

## 8. Out of Scope
- **Real STT** (needs a backend contract — Ask First): the text remains a stub.
- **Enter animations for FlashList rows** (D4): they require `prepareLayoutAnimationRender` and may be duplicated.
- **`NativeTabs`** (DI §7.11 [open]) — no change.
- **Expanding `haptic` with moments not mentioned in DI §7.6** and **Pulsar** — deferred.
- **The web DOM warning** in Saved/Assistant — out of scope.
