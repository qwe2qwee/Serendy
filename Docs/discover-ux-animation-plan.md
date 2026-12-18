# Plan: Developing the Discover Page — UX and Motion

Agreed scope: **Discover page only** + moving motion tokens to `src/theme` so they become importable.
Selected additions: **Calm position indicator** + **animated swipe hint**. (No save-button pulse.)

Primary motion reference: the official Reanimated docs (4.x) and official Gesture Handler docs (3.x), verified below against the type files actually installed in `node_modules`.

> **Implementation status:** ✅ Implemented in code (update 2026-12-19). The "Current State" and "Proposed Changes" sections below describe the pre-implementation state and are kept as a plan record; **the code is the source of truth for the actual state**. Actually implemented: moved `motion.ts` to `src/theme` and imported it, horizontal breathing room `FEED_GUTTER=space.xl`, exit/enter transition via `motion.exit`/`motion.enter`, upgraded to `usePanGesture`, `position / totalCount` position indicator, animated swipe hint, `useMotion()` for Reduce Motion, and `Image.prefetch` for the next item inside [useDiscoverViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/viewmodel/useDiscoverViewModel.ts#L85).

---

## 1. Summary

The Discover page is the "heart" (DI 11.1, MB 5.1). A review of the code and screenshots reveals three core problems:

1. **No horizontal breathing room**: the screen's side margin is only `space.lg` = 16, the card fills almost the entire width, and the card and button bar stick to the edge (screenshots `step_6.png`, `step_7.png`).
2. **Dead card transition**: on Next/Previous there is no exit/enter animation — the code resets `translateY.value = 0` immediately then swaps the content (`DiscoverView.tsx#L73-L86`), making the switch appear sudden and dry.
3. **Motion tokens unused**: the motion tokens file (durations, curves, springs, haptics) was in an incorrect path `assets/theme/motion.ts` and **is not imported in any file**, and Discover was using `withSpring(0)` with the default and no identity. *(Later moved to `src/theme/motion.ts` and is now imported via `@/theme` — see implementation status above.)*

Goal: a **calm, psychologically comfortable** discovery feed (no annoyance), with short natural transitions based on official tokens, clear breathing room, while respecting Reduce Motion.

---

## 2. Current State Analysis

### 2.1 Files Involved
- [DiscoverView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx) — the view (all visual changes here).
- [useDiscoverViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/viewmodel/useDiscoverViewModel.ts) — provides `position` and `totalCount` (at the time they were **not displayed** in the UI; they are now displayed as a position indicator).
- [motion.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts) — motion tokens; moved to `src/theme` and is now imported via `@/theme`.
- [index.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/index.ts) — re-exports motion tokens.
- [tokens.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/tokens.ts) — `space` (xs4/sm8/md12/lg16/xl24/xxl32/xxxl48), `radius.card=24`, `opacity.pressedScale=0.97`.

### 2.2 Identified Problems (from Code + Screenshots)
| # | Problem | Evidence from Code |
|---|---|---|
| A | Small horizontal margin (16) and a card that fills the width | `stage.paddingHorizontal: space.lg` at [L456](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx#L452-L458), and `cardWidth` is computed from the full `stage.width` (including padding) at [L95-L98](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx#L95-L98) |
| B | No transition between cards | `translateY.value = 0; runOnJS(onNextCard)()` immediately at [L73-L86](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx#L73-L86) |
| C | Default spring, not identity | `withSpring(0)` with no config at [L84](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx#L84) |
| D | Old gesture (Builder) despite the `usePanGesture` recommendation | `Gesture.Pan()` at [L64](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx#L64) — types explicitly declare `@deprecated` |
| E | Gesture object recreated on every render | `panGesture` is not inside `useMemo` |
| F | Reduce Motion is read manually (`AccessibilityInfo`) instead of `useReducedMotion` | [L46-L62](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx#L46-L62) |
| G | `position`/`totalCount` not displayed | [useDiscoverViewModel.ts#L89-L90](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/viewmodel/useDiscoverViewModel.ts#L86-L92) |
| H | No preloading of next images (MB 9.1) | No `Image.prefetch` in Discover |

### 2.3 Technical Facts Verified from Official Sources/Installed Types
- Installed: `react-native-reanimated@4.7.1`, `react-native-worklets@0.13.3`, `react-native-gesture-handler@3.3.0` (package.json).
- `withSpring` has two modes: physical `{stiffness,damping,mass}` or duration-based `{duration,dampingRatio,clamp}`; `duration` is **perceived** (actual ≈ 1.5×); supports `velocity`, `overshootClamping`, and `reduceMotion` (default `ReduceMotion.System`); and a callback that receives `finished`.
- Inputs/outputs: `usePanGesture` supports `activeOffsetY` and `onBegin/onActivate/onUpdate/onDeactivate/onFinalize`, and the event provides `translationY` and `velocityY` (verified in `PanTypes.d.ts` and `ConfigTypes.d.ts`).
- `useReducedMotion` and `ReduceMotion` are exported from reanimated 4.7.1 (verified in `index.d.ts`).
- Reanimated docs recommendation: define gesture handlers outside the component or inside `useMemo`; and animate on the UI thread with shared values only.

---

## 3. Proposed Changes

### 3.1 Move Motion Tokens to `src/theme` (Prerequisite for Import)
- **Move** `assets/theme/motion.ts` → `src/theme/motion.ts` with the same content (no logical change). Reason: the path `@/theme/*` resolves to `src/theme/*`; placing a TS file inside `assets/` is structurally incorrect.
- Add a re-export in [src/theme/index.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/index.ts):
  ```ts
  export { bezier, duration, easing, gesture, haptic, motion, spring, useMotion } from '@/theme/motion';
  ```
- Confirm there is no old importer (grep confirmed: nobody imports the file) → no side effects.
- Note: `haptic` is used internally in discover; we will call `haptic.save` on save instead of the current call if needed (see 3.7).

### 3.2 Horizontal Breathing Room (Problem A)
Goal: clear side margins and a "frame" feel around the card, without excessive shrinking.

- In [DiscoverView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx):
  - Change `stage.paddingHorizontal` from `space.lg` (16) to **`space.xl` (24)**, and add a constant:
    ```ts
    const FEED_GUTTER = space.xl; // 24
    ```
  - Make the width calculation explicit relative to content area (instead of raw `stage.width`):
    ```ts
    const contentWidth = Math.max(0, stage.width - FEED_GUTTER * 2);
    const cardWidth = contentWidth > 0
      ? Math.min(CARD_MAX_WIDTH, contentWidth, availableHeight > 0 ? availableHeight * (4 / 5) : CARD_MAX_WIDTH)
      : undefined;
    ```
  - Lower `CARD_MAX_WIDTH` from `440` to **`400`** (on phones the width is already limited by contentWidth, and this value caps expansion on large/foldable screens).
  - Increase the vertical gap between the card and the rows below it from `space.md` (12) to **`space.lg` (16)** in `feedContent.gap`.
- Impact: on a 390pt phone: content width = 342, actual card width = 342 (previously 358) + 24 margins on each side → clear breathing room. On wide web the card stays centered with width ≤ 400.

> This is an intentional visual change matching your request. The value `24` is adjustable from a single location (`FEED_GUTTER`).

### 3.3 Smooth Card Transition + Gesture Upgrade (Problems B, C, D, E)
All motion runs on the UI thread with shared values (no React state), and the transition = **exit in the direction then enter from the opposite side**.

- Upgrade the gesture to `usePanGesture` (RNGH 3) with `useMemo`, and read `canGoPrevious` from a shared value to avoid stale closure:
  ```ts
  const canGoPreviousSV = useSharedValue(canGoPrevious);
  useEffect(() => { canGoPreviousSV.value = canGoPrevious; }, [canGoPrevious]);
  ```
- Shared values: `translateY`, `opacity`, `lock` (a barrier preventing double-swiping during the transition).
- Gesture object (inside `useMemo`, with no dependency on changing props):
  ```ts
  const pan = usePanGesture({
    activeOffsetY: [-12, 12],
    onUpdate: (e) => {
      if (lock.value) return;
      const up = e.translationY < 0;
      const factor = up ? 0.65 : (canGoPreviousSV.value ? 0.65 : 0.18);
      translateY.value = e.translationY * factor;
      opacity.value = 1 - Math.min(Math.abs(translateY.value) / 600, 0.35);
    },
    onDeactivate: (e) => {
      if (lock.value) return;
      const next = e.translationY < -SWIPE_UP_THRESHOLD || e.velocityY < -800;
      const prev = canGoPreviousSV.value &&
        (e.translationY > SWIPE_DOWN_THRESHOLD || e.velocityY > 800);
      if (next) runNext();
      else if (prev) runPrevious();
      else translateY.value = withSpring(0, { ...spring.settle, velocity: e.velocityY });
    },
  });
  ```
- `runNext` / `runPrevious` (worklets) empty the card with a `withTiming` motion matching the tokens (`motion.exit`: 200ms, emphasizedAccelerate) then call a JS function via `scheduleOnRN`:
  ```ts
  const EXIT_DISTANCE = ...; // stage height + margin
  const runNext = () => {
    lock.value = true;
    opacity.value = withTiming(0, { duration: motion.exit.duration, easing: motion.exit.easing });
    translateY.value = withTiming(-EXIT_DISTANCE, { duration: motion.exit.duration, easing: motion.exit.easing }, (f) => {
      if (f) scheduleOnRN(onNextCard);
    });
  };
  ```
  (and likewise `runPrevious` in the opposite direction `+EXIT_DISTANCE`.)
- **New card entry**: `useEffect` on `uiState.currentItem.productId`:
  ```ts
  useEffect(() => {
    if (uiState.status !== 'ready') return;
    if (reduced) { // Reduce Motion: fade only ≤150ms
      opacity.value = withTiming(1, { duration: 150 });
    } else {
      translateY.value = 28;          // slightly from below
      opacity.value = 0;
      translateY.value = withTiming(0, { duration: motion.enter.duration, easing: motion.enter.easing });
      opacity.value = withTiming(1, { duration: motion.enter.duration });
    }
    lock.value = false;
  }, [uiState.status, uiState.status === 'ready' ? uiState.currentItem.productId : null, reduced]);
  ```
- **Buttons** Next/Previous invoke the same transition to preserve the same feel: we add two wrappers in the view, `handleNext`/`handlePrevious`, that check `lock`, then drive the worklet via simple `runOnUI`/`scheduleOnRN`, then call `onNextCard`/`onPreviousCard`. (The ViewModel stays pure with no motion — matching MVVM.)
- **Performance**: `useAnimatedStyle` consumes only `transform`+`opacity` (outside layout, runs on UI thread).
- **Preloading (H / MB 9.1)**: after advancing, `Image.prefetch` for the next item's image (and the previous item's image when going back) to avoid an empty image flash during entry:
  ```ts
  useEffect(() => {
    const next = feedItems?.[index + 1]; // passed or derived from VM
  }, ...);
  ```
  (we keep this minimum: prefetch for one upcoming item only.)

### 3.4 Calm Position Indicator (Problem G)
- Display a small line between the card and buttons: `{position} / {totalCount}` in `textMuted` color and `type.caption` size with `fontVariant: ['tabular-nums']` (consistent Western numerals, DI 10.3).
- Source: `uiState.position` and `uiState.totalCount` which already exist (no change to VM).
- Accessibility: `accessibilityLabel={`Item ${position} of ${totalCount}`}`.
- **No progress bar** intentionally: a bar suggests pressure to "finish the list", while a calm number gives a sense of progress without psychological annoyance.
- Its height is added to `reservedBelowCard` within the `availableHeight` calculation (~24).

### 3.5 Animated Swipe Hint (First Card Only)
- Shown only when `uiState.showSwipeHint` (first card, once — existing behavior).
- A one-time subtle animation instead of static text: a gentle card nudge up and back (`withSequence(withTiming(-10, …), withTiming(0, …))` twice), or a periodic small chevron/hand motion with amplitude 4–6px and duration ~1.2s, with the current text below it.
- **Reduce Motion**: text stays static with no motion (DI 7.5).
- Implemented in a `useEffect` tied to `showSwipeHint`, with independent shared values (`hintOffset`) so it does not conflict with the card's `translateY`.

### 3.6 Respecting Reduce Motion (Problem F)
- Replace the manual `AccessibilityInfo` listener + `reduceMotion` state with `useReducedMotion()` from Reanimated (the official source of truth, and `withSpring/withTiming` honor `ReduceMotion.System` automatically).
- When active: all transitions become fades ≤ 150ms with no translation, no shake, and no spring (per DI 7.5 and `useMotion().ms`).
- Optionally: rely on `useMotion()` exported from `@/theme` for consistency.

### 3.7 Small Points (In Scope, Low Risk)
- Use `haptic` from the tokens instead of a direct call on save if we want to unify haptic feedback (the current save behavior works and emits vibration from `demoCatalogStore`; **we do not change it** unless requested — to avoid scope creep).
- **Keep Next/Previous/Save buttons always visible** (WCAG 2.2 SC 2.5.7 and DI 7.2 requirement) — we do not remove them.
- Do not add: sound, auto-scroll, long bouncy springs, or a psychologically pressuring counter.

---

## 4. Assumptions and Decisions
- **D1**: Scope is Discover only + moving `motion.ts` to `src/theme` (agreed).
- **D2**: Side margin `space.xl` (24) and `CARD_MAX_WIDTH = 400` as a starting point, adjustable from a single location.
- **D3**: Transition = `withTiming` exit in the direction (motion.exit) then enter from the opposite side (motion.enter) — gives a "deck of cards" feel without an annoying bouncy spring.
- **D4**: The gesture is upgraded to `usePanGesture` (the official recommendation; `Gesture.Pan()` is marked `@deprecated`). If any compatibility obstacle appears, we temporarily fall back to `Gesture.Pan()` inside `useMemo` only.
- **D5**: Position indicator is a calm number with no progress bar.
- **D6**: We do not touch any other screen (Saved/Search/Assistant/Details), nor `app.json`, nor any file in `Docs/`.

## 5. Out of Scope (Notes Only)
- Browser warning `<button> cannot contain a nested...` appearing in Saved/Assistant screenshots (`step_12.png`, `step_16.png`) — a web-specific DOM issue in screens outside Discover.
- The full white screen in `step_2.png` (web startup flash before hydration) — web-specific, not the Discover page.
We do not address either in this plan; mentioning them for awareness.

---

## 6. Verification Steps
1. `npx tsc --noEmit` — zero errors (especially `usePanGesture` and `scheduleOnRN` types).
2. `npx expo lint` — zero new warnings (especially hooks/deps rules in `useMemo`/`useEffect`).
3. Manually (Development build, not Expo Go — DI 7.10):
   - Breathing room: clear side margins around the card and buttons on a narrow phone (≤360pt) and a wide phone.
   - Transition: Next/Previous (button + swipe) show a smooth exit-then-enter with no jump; no double-swipe on rapid taps (`lock` barrier).
   - Position indicator: shows `n / N` and increases/decreases correctly when navigating and going back.
   - Swipe hint: appears once with a gentle nudge, then does not return after the first interaction.
   - Reduce Motion triggered from system settings: everything becomes a fade ≤150ms with no nudge.
   - Wide web (≥768): card is centered with wide margins.
   - RTL (if Arabic layout is enabled): layout is correct (position indicator and buttons use logical properties — checklist).
4. Performance: no reading of shared values on the JS thread inside the view, `useMemo` for the gesture, and verify 60fps when swiping on a real device.

## 7. Affected Files (Summary)
| File | Change |
|---|---|
| `assets/theme/motion.ts` → `src/theme/motion.ts` | Move (no logical change) |
| `src/theme/index.ts` | Re-export motion tokens |
| `src/features/discover/view/DiscoverView.tsx` | Margins, transition, `usePanGesture`, position indicator, animated hint, Reduce Motion, prefetch |
| ViewModel / rest of screens | No change |
