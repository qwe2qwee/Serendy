import { Image, type ImageProps } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { motion, radius, useTheme } from '@/theme';

interface ProductVisualProps {
  source?: ImageProps['source'] | null;
  /** Remote url used when no local source is passed. Empty string shows the fallback. */
  url?: string;
  title: string;
  /** Pass null to size the frame from style width/height instead of 4:5. */
  aspectRatio?: number | null;
  style?: StyleProp<ViewStyle>;
}

/**
 * Product photography surface. Name and price stay outside this frame (DI 6.7)
 * so a failed image is an icon, not a second copy of the title.
 */
export function ProductVisual({
  source,
  url,
  title,
  aspectRatio = 4 / 5,
  style,
}: ProductVisualProps) {
  const theme = useTheme();
  const [hasError, setHasError] = useState(false);
  const resolved = source ?? (url ? { uri: url } : null);
  const showFallback = !resolved || hasError;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.surface2 },
        aspectRatio != null ? { aspectRatio } : null,
        style,
      ]}
    >
      {showFallback ? (
        <SymbolView
          name={{ ios: 'photo', android: 'image', web: 'image' }}
          size={36}
          tintColor={theme.textMuted}
        />
      ) : (
        <Image
          source={resolved}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={motion.placeholderFade.duration}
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
});
