import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, space, type, useTheme } from '@/theme';

interface ProductVisualProps {
  url: string;
  title: string;
  aspectRatio?: number;
  style?: StyleProp<ViewStyle>;
  isDemo?: boolean;
}

/**
 * Shared 4:5 (default) product visual surface with expo-image caching,
 * graceful image-failed fallback, and explicit demo placeholder handling.
 */
export function ProductVisual({
  url,
  title,
  aspectRatio = 4 / 5,
  style,
  isDemo = false,
}: ProductVisualProps) {
  const theme = useTheme();
  const [hasError, setHasError] = useState(false);

  const showFallback = !url || hasError;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.surface2, aspectRatio },
        style,
      ]}
    >
      {showFallback ? (
        <View style={styles.fallback}>
          <SymbolView
            name={{ ios: 'photo', android: 'image', web: 'image' }}
            size={36}
            tintColor={theme.textMuted}
          />
          <Text
            numberOfLines={2}
            style={[styles.fallbackTitle, { color: theme.textMuted }]}
          >
            {isDemo ? `Demo preview · ${title}` : title}
          </Text>
        </View>
      ) : (
        <Image
          source={{ uri: url }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={200}
          onError={() => setHasError(true)}
          accessibilityLabel={title}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: radius.card,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallback: {
    paddingHorizontal: space.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  fallbackTitle: {
    ...type.caption,
    textAlign: 'center',
  },
});
