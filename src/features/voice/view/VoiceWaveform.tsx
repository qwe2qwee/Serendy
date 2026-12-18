import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { duration, easing, radius, space, useMotion, useTheme } from '@/theme';

export interface VoiceWaveformProps {
  /** Bar heights in dp. */
  bars: readonly number[];
  /** Whether audio is being captured right now. */
  active: boolean;
}

/**
 * Live-recording waveform (DI 7.4). The columns breathe on the UI thread through
 * a shared value, so the sheet never re-renders while listening. Under Reduce
 * Motion, or when inactive, the columns stay perfectly still.
 */
export function VoiceWaveform({ bars, active }: VoiceWaveformProps) {
  const theme = useTheme();

  return (
    <View
      style={styles.waveform}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {bars.map((height, index) => (
        <WaveBar
          key={index}
          height={height}
          index={index}
          active={active}
          color={theme.accentText}
        />
      ))}
    </View>
  );
}

interface WaveBarProps {
  height: number;
  index: number;
  active: boolean;
  color: string;
}

function WaveBar({ height, index, active, color }: WaveBarProps) {
  const { reduced } = useMotion();
  const scaleY = useSharedValue(1);

  useEffect(() => {
    if (!active || reduced) {
      cancelAnimation(scaleY);
      // Reduce Motion: no transform animation at all — settle instantly.
      scaleY.value = 1;
      return;
    }

    // Token-derived cycle variation (250 / 350 / 450 / 550 ms) so neighbouring
    // columns drift out of phase without any hardcoded duration or curve.
    const cycle = duration.medium1 + (index % 4) * duration.short2;
    scaleY.value = withDelay(
      index * duration.short1,
      withRepeat(
        withSequence(
          withTiming(0.5, { duration: cycle, easing: easing.standard }),
          withTiming(1, { duration: cycle, easing: easing.standard })
        ),
        -1,
        true
      )
    );

    return () => {
      cancelAnimation(scaleY);
    };
  }, [active, index, reduced, scaleY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: scaleY.value }],
  }));

  return (
    <Animated.View
      style={[styles.waveBar, { height, backgroundColor: color }, animatedStyle]}
    />
  );
}

const styles = StyleSheet.create({
  waveform: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
    height: 40,
  },
  waveBar: {
    width: 4,
    borderRadius: radius.pill,
  },
});
