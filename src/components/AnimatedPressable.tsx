import { useEffect, useState, type ComponentProps } from 'react';
import {
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { duration, motion, opacity, useMotion } from '@/theme';

const AnimatedPressableBase = Animated.createAnimatedComponent(Pressable);

/**
 * Writes to a SharedValue through a module-scope helper (same pattern as DiscoverView).
 * The React Compiler immutability lint rule forbids mutating a value that is also an
 * effect dependency, so the assignment is kept out of the component scope.
 */
function assignShared<T>(target: SharedValue<T>, value: T) {
  'worklet';
  target.value = value;
}

export type AnimatedPressableProps = Omit<PressableProps, 'style' | 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & {
    /** Static style (no `({ pressed }) => …` function). */
    style?: StyleProp<ViewStyle>;
    /** Applied only while pressed (e.g. a pressed background colour). */
    pressedStyle?: StyleProp<ViewStyle>;
    /** Press feedback kind. `'none'` leaves the element untouched (see Discover/Product conditionals). */
    pressFeedback?: 'scale' | 'opacity' | 'none';
    /** Scale target while pressed. Defaults to DI 7.4's 0.97 (`opacity.pressedScale`). */
    scaleTo?: number;
    /** Pass a stable per-item id when rendered inside a recycling list (FlashList) to reset state. */
    recycleKey?: string | number;
  };

/**
 * Shared pressable with UI-thread press feedback (DI 7.4).
 *
 * Runs the scale/opacity animation on the Reanimated UI thread from the JS
 * `onPressIn`/`onPressOut` callbacks (writing a shared value needs no re-render).
 * Under Reduce Motion it fades only, <= 150 ms, with no scale (DI 7.5).
 *
 * Uses the plain react-native `Pressable` (lighter to mount than RNGH's) — the
 * 0.97 press scale is centred, so the touch area stays ≥ the visual bounds.
 */
export function AnimatedPressable({
  style,
  pressedStyle,
  pressFeedback = 'scale',
  scaleTo = opacity.pressedScale,
  recycleKey,
  disabled,
  onPressIn,
  onPressOut,
  ref,
  ...rest
}: AnimatedPressableProps) {
  const { reduced, ms } = useMotion();
  const scale = useSharedValue(1);
  const alpha = useSharedValue(disabled ? opacity.disabled : 1);
  const [pressed, setPressed] = useState(false);

  // Keep the baseline (disabled alpha) and reset after a recycling list reuses the view.
  useEffect(() => {
    assignShared(scale, 1);
    assignShared(alpha, disabled ? opacity.disabled : 1);
  }, [disabled, recycleKey, scale, alpha]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: alpha.value,
  }));

  const handlePressIn = (event: GestureResponderEvent) => {
    if (!disabled && pressFeedback !== 'none') {
      const fade = pressFeedback === 'opacity' || reduced;
      if (fade) {
        assignShared(alpha, withTiming(reduced ? 0.88 : 0.9, { duration: ms(duration.short2) }));
      } else {
        assignShared(scale, withTiming(scaleTo, motion.press));
      }
      if (pressedStyle) {
        setPressed(true);
      }
    }
    onPressIn?.(event);
  };

  const handlePressOut = (event: GestureResponderEvent) => {
    if (!disabled && pressFeedback !== 'none') {
      assignShared(scale, withTiming(1, motion.press));
      assignShared(alpha, withTiming(1, { duration: ms(duration.short2) }));
      if (pressedStyle) {
        setPressed(false);
      }
    }
    onPressOut?.(event);
  };

  return (
    <AnimatedPressableBase
      ref={ref}
      {...rest}
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        style,
        pressFeedback !== 'none' ? animatedStyle : null,
        pressed && pressedStyle ? pressedStyle : null,
      ]}
    />
  );
}
