import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import splashLogo from '@/assets/images/splash-icon.png';
import type { DiscoverPreviewViewModel } from '@/features/discover/viewmodel/useDiscoverPreviewViewModel';
import { brand, opacity, radius, space, touch, type, useTheme } from '@/theme';

/**
 * Pure presentational View for the Serendy MVVM foundation screen.
 * Renders strictly from ViewModel state/commands and design tokens.
 */
export function DiscoverFoundationView({
  uiState,
  themeMode,
  resolvedScheme,
  onSelectThemeMode,
}: DiscoverPreviewViewModel) {
  const theme = useTheme();

  if (uiState.status !== 'ready') {
    const fallbackText =
      uiState.status === 'empty'
        ? uiState.message
        : uiState.status === 'unavailable'
          ? uiState.reason
          : uiState.status === 'error'
            ? uiState.code
            : 'Loading...';

    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>{fallbackText}</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.card, { backgroundColor: theme.surface1 }]}>
        <View style={[styles.logoFrame, { backgroundColor: brand.black }]}>
          <Image
            source={splashLogo}
            style={styles.logoImage}
            contentFit="contain"
            accessibilityLabel="Serendy logo"
          />
        </View>

        <Text style={[styles.title, { color: theme.textHeading }]}>{uiState.title}</Text>
        <Text style={[styles.subtitle, { color: theme.textBody }]}>{uiState.subtitle}</Text>

        <Text style={[styles.caption, { color: theme.textMuted }]}>
          Theme mode ({resolvedScheme})
        </Text>

        <View style={styles.chipRow}>
          {uiState.themeOptions.map(({ mode, label }) => {
            const active = themeMode === mode;
            return (
              <Pressable
                key={mode}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Switch theme to ${label}`}
                onPress={() => onSelectThemeMode(mode)}
                style={({ pressed }) => [
                  styles.chip,
                  {
                    backgroundColor: active ? theme.accentFill : theme.surface2,
                    transform: [{ scale: pressed ? opacity.pressedScale : 1 }],
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? theme.onAccentFill : theme.textBody },
                  ]}
                >
                  {active ? `✓ ${label}` : label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: radius.card,
    padding: space.xl,
    gap: space.md,
  },
  logoFrame: {
    width: 64,
    height: 64,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImage: {
    width: 56,
    height: 56,
  },
  title: {
    ...type.display,
  },
  subtitle: {
    ...type.body,
  },
  caption: {
    ...type.caption,
    marginTop: space.xs,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: touch.gap,
  },
  chip: {
    minHeight: touch.min,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    ...type.label,
  },
});
