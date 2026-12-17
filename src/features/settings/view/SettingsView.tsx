import { SymbolView } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { SettingsViewModel } from '@/features/settings/viewmodel/useSettingsViewModel';
import { opacity, radius, space, touch, type, useTheme } from '@/theme';

/** Presentational Settings & Privacy screen (DI 11). */
export function SettingsView({
  themeMode,
  resolvedScheme,
  themeOptions,
  onSelectThemeMode,
  onOpenFeedback,
  onBack,
}: SettingsViewModel) {
  const theme = useTheme();

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.bg }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={onBack}
          style={({ pressed }) => [
            styles.backBtn,
            { backgroundColor: theme.surface2, opacity: pressed ? 0.75 : 1 },
          ]}
        >
          <SymbolView
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            size={20}
            tintColor={theme.textBody}
          />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.textHeading }]}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.card, { backgroundColor: theme.surface1 }]}>
          <Text style={[styles.sectionTitle, { color: theme.textHeading }]}>Appearance</Text>
          <Text style={[styles.caption, { color: theme.textMuted }]}>
            Active scheme: {resolvedScheme}
          </Text>

          <View style={styles.chipRow}>
            {themeOptions.map(({ mode, label }) => {
              const active = themeMode === mode;
              return (
                <Pressable
                  key={mode}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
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

        <View style={[styles.card, { backgroundColor: theme.surface1 }]}>
          <Text style={[styles.sectionTitle, { color: theme.textHeading }]}>
            Market & Currency (Demo)
          </Text>
          <Text style={[styles.body, { color: theme.textBody }]}>
            EU Preview · Prices formatted per offer currency (EUR / CHF).
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send Beta feedback"
          onPress={onOpenFeedback}
          style={({ pressed }) => [
            styles.primaryButton,
            {
              backgroundColor: pressed ? theme.accentFillPressed : theme.accentFill,
              transform: [{ scale: pressed ? opacity.pressedScale : 1 }],
            },
          ]}
        >
          <Text style={[styles.primaryText, { color: theme.onAccentFill }]}>
            Send Beta Feedback
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  backBtn: {
    width: touch.min,
    height: touch.min,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...type.title,
  },
  scrollContent: {
    paddingHorizontal: space.lg,
    paddingBottom: space.xxl,
    gap: space.md,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  card: {
    borderRadius: radius.card,
    padding: space.lg,
    gap: space.sm,
  },
  sectionTitle: {
    ...type.headline,
  },
  caption: {
    ...type.caption,
  },
  body: {
    ...type.body,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: touch.gap,
    marginTop: space.xs,
  },
  chip: {
    minHeight: touch.min,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    ...type.label,
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    ...type.label,
  },
});
