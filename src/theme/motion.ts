// theme/motion.ts — Serendy Motion Tokens v1.0
//
// Target stack (checked against official docs, December 2026):
//   Expo SDK 58 (React Native 0.88, New Architecture only)
//   react-native-reanimated 4.x + react-native-worklets
//   react-native-gesture-handler 3.x
//   expo-haptics (SDK 58)
//
// Verified from docs:  withSpring has two modes (physics: stiffness/damping/mass,
//   duration-based: duration/dampingRatio/clamp); `duration` is PERCEPTUAL and the
//   real duration is about 1.5x. scheduleOnRN (react-native-worklets) replaces
//   runOnJS. usePanGesture({ onBegin, onActivate, onUpdate, onDeactivate, onFinalize }).
//   expo-haptics: impactAsync, selectionAsync, notificationAsync, performAndroidHapticsAsync.
// NOT re-verified in docs: Easing.bezier signature, event.velocityY name in RNGH 3,
//   exact ReduceMotion.System behavior. Check these against installed types.

import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutDown,
  ReduceMotion,
  useReducedMotion,
} from 'react-native-reanimated';

// ---------------------------------------------------------------------------
// Durations (ms). Material 3 duration tokens, 50 ms steps.
// Short = small elements, medium = most transitions, long = large screen changes.
// ---------------------------------------------------------------------------
export const duration = {
  short1: 50,
  short2: 100,
  short3: 150,
  short4: 200,
  medium1: 250,
  medium2: 300,
  medium3: 350,
  medium4: 400,
  long1: 450,
  long2: 500,
  long3: 550,
  long4: 600,
} as const;

// ---------------------------------------------------------------------------
// Easing curves (cubic-bezier). Material 3 easing tokens.
// Enter = decelerate, exit = accelerate. Exits are shorter than enters.
// ---------------------------------------------------------------------------
export const bezier = {
  standard: [0.2, 0, 0, 1],
  standardDecelerate: [0, 0, 0, 1],
  standardAccelerate: [0.3, 0, 1, 1],
  emphasizedDecelerate: [0.05, 0.7, 0.1, 1],
  emphasizedAccelerate: [0.3, 0, 0.8, 0.15],
} as const;

export const easing = {
  standard: Easing.bezier(...bezier.standard),
  standardDecelerate: Easing.bezier(...bezier.standardDecelerate),
  standardAccelerate: Easing.bezier(...bezier.standardAccelerate),
  emphasizedDecelerate: Easing.bezier(...bezier.emphasizedDecelerate),
  emphasizedAccelerate: Easing.bezier(...bezier.emphasizedAccelerate),
};

// ---------------------------------------------------------------------------
// Roles used by Serendy screens (design doc section 7.4)
// ---------------------------------------------------------------------------
export const motion = {
  press: { duration: duration.short2, easing: easing.standard },         // scale to 0.97
  select: { duration: duration.short3, easing: easing.standard },        // chip, toggle
  small: { duration: duration.short4, easing: easing.standard },         // badges, icons
  enter: { duration: duration.medium2, easing: easing.emphasizedDecelerate },
  exit: { duration: duration.short4, easing: easing.emphasizedAccelerate },
  sheet: { duration: duration.medium3, easing: easing.emphasizedDecelerate },
  screen: { duration: duration.medium4, easing: easing.emphasizedDecelerate },
  placeholderFade: { duration: duration.short4 },                        // expo-image transition
} as const;

// ---------------------------------------------------------------------------
// Springs for gestures (duration-based mode of withSpring).
// `duration` is perceptual: 240 means roughly 360 ms of real motion.
// dampingRatio 1 = no bounce, below 1 = bounce. Starting points; tune on devices.
// Apple's "bounce" scale is not the same scale as Reanimated's dampingRatio.
// ---------------------------------------------------------------------------
export const spring = {
  settle: { duration: 240, dampingRatio: 1 },
  snappy: { duration: 220, dampingRatio: 0.9, overshootClamping: true },
  playful: { duration: 320, dampingRatio: 0.6 }, // only for the Save heart moment
} as const;

// ---------------------------------------------------------------------------
// Gesture starting values (library defaults, not a standard). Tune on devices.
// ---------------------------------------------------------------------------
export const gesture = {
  dismissDistanceRatio: 0.3, // fraction of the screen dimension
  dismissVelocity: 800,      // px/s
} as const;

// ---------------------------------------------------------------------------
// Reduce Motion policy: fade only, 150 ms at most, no shimmer, no parallax.
// Note: Reanimated animations default to ReduceMotion.System, which responds to the
// system setting by itself. Check on a device what it does to your springs, and
// decide whether to override per animation.
// ---------------------------------------------------------------------------
export function useMotion() {
  const reduced = useReducedMotion();
  const ms = (d: number) => (reduced ? Math.min(d, duration.short3) : d);
  return { reduced, ms };
}

// ---------------------------------------------------------------------------
// Enter/Exit layout presets (DI 7.4 / 7.5).
// Under Reduce Motion, Reanimated layout animations reach their endpoint
// instantly and exiting is omitted, so we opt back IN to a plain <=150 ms fade
// via ReduceMotion.Never (the pattern shown in the official accessibility docs).
// ---------------------------------------------------------------------------
export function enterPreset(reduced: boolean) {
  return reduced
    ? FadeIn.duration(duration.short3).reduceMotion(ReduceMotion.Never)
    : FadeInDown.duration(motion.enter.duration).reduceMotion(ReduceMotion.System);
}

export function exitPreset(reduced: boolean) {
  return reduced
    ? FadeOut.duration(duration.short3).reduceMotion(ReduceMotion.Never)
    : FadeOutDown.duration(motion.exit.duration).reduceMotion(ReduceMotion.System);
}

// ---------------------------------------------------------------------------
// Haptics (expo-haptics). Never carry information by vibration alone:
// iOS does nothing in Low Power Mode, when the user disabled the Taptic Engine,
// while the camera is active, or while dictation is active (voice search).
// On Android, performAndroidHapticsAsync is preferred over the Vibrator-based calls.
// ---------------------------------------------------------------------------
const android = Platform.OS === 'android';
const web = Platform.OS === 'web';

// expo-haptics is unsupported on web; every call is fire-and-forget and must never throw.
const run = (fn: () => Promise<void>): Promise<void> => {
  if (web) {
    return Promise.resolve();
  }
  try {
    return fn().catch(() => {});
  } catch {
    return Promise.resolve();
  }
};

export const haptic = {
  save: (saved: boolean) =>
    run(() =>
      android
        ? Haptics.performAndroidHapticsAsync(
            saved ? Haptics.AndroidHaptics.Toggle_On : Haptics.AndroidHaptics.Toggle_Off
          )
        : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    ),
  select: () => run(() => Haptics.selectionAsync()),
  error: () =>
    run(() =>
      android
        ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Reject)
        : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
    ),
  record: (starting: boolean) =>
    run(() =>
      android
        ? Haptics.performAndroidHapticsAsync(
            starting ? Haptics.AndroidHaptics.Gesture_Start : Haptics.AndroidHaptics.Gesture_End
          )
        : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    ),
};
