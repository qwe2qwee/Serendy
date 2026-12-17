import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';

import { radius, space, type, useTheme } from '@/theme';
import type { AvailabilityStatus } from '@/types/product';

interface AvailabilityBadgeProps {
  status: AvailabilityStatus;
  onImage?: boolean;
}

/**
 * Displays honest availability status paired with an icon (never color alone, DI 8.2 / 9).
 */
export function AvailabilityBadge({ status, onImage = false }: AvailabilityBadgeProps) {
  const theme = useTheme();

  if (status === 'unknown') {
    return (
      <View
        style={[
          styles.pill,
          { backgroundColor: onImage ? theme.overlay : theme.surface2 },
        ]}
      >
        <Text style={[styles.text, { color: onImage ? theme.textBody : theme.textMuted }]}>
          Price may vary at store
        </Text>
      </View>
    );
  }

  const isAvailable = status === 'available';
  const textColor = isAvailable
    ? onImage
      ? theme.accentOnImage
      : theme.accentText
    : theme.textMuted;

  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: onImage ? theme.overlay : theme.surface2 },
      ]}
    >
      <SymbolView
        name={
          isAvailable
            ? { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }
            : { ios: 'nosign', android: 'block', web: 'block' }
        }
        size={13}
        tintColor={textColor}
      />
      <Text style={[styles.text, { color: textColor }]}>
        {isAvailable ? 'In stock' : 'Unavailable'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
  },
  text: {
    ...type.caption,
    fontWeight: '600',
  },
});
