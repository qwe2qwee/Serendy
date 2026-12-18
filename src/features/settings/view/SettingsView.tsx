import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import type { SettingsViewModel } from '@/features/settings/viewmodel/useSettingsViewModel';
import { radius, space, touch, type, useTheme } from '@/theme';

/** Presentational Settings, Localization, Identity, Privacy & Demo Analytics screen (DI 11). */
export function SettingsView({
  themeMode,
  resolvedScheme,
  themeOptions,
  market,
  markets,
  session,
  appVersion,
  recordedEvents,
  onSelectThemeMode,
  onSelectMarket,
  onToggleNotifications,
  onConfirmAge,
  onUpgradeDemoAccount,
  onDeleteDemoAccount,
  onOpenFeedback,
  onBack,
}: SettingsViewModel) {
  const theme = useTheme();
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);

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
            {/* Segmented Control (single-choice), NOT a Filter Chip: it deliberately
                keeps surface3 + borderStrong + a ✓ glyph for the active option instead of
                DI 6.3's accentFill. Filling every selector with Lime would break the
                one-Lime-per-screen discipline, since "Send Beta Feedback" is the single
                accent signal here (DI 6.2). Decision recorded in the audit plan (#7). */}
            {themeOptions.map(({ mode, label }) => {
              const active = themeMode === mode;
              return (
                <AnimatedPressable
                  key={mode}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => onSelectThemeMode(mode)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? theme.surface3 : theme.surface2,
                      borderColor: active ? theme.borderStrong : 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      {
                        color: active ? theme.textHeading : theme.textBody,
                        fontWeight: active ? '700' : '600',
                      },
                    ]}
                  >
                    {active ? `✓ ${label}` : label}
                  </Text>
                </AnimatedPressable>
              );
            })}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface1 }]}>
          <Text style={[styles.sectionTitle, { color: theme.textHeading }]}>Market & Currency</Text>
          <Text style={[styles.caption, { color: theme.textMuted }]}>
            Selected: {market.label} · Locale {market.locale}
          </Text>

          <View style={styles.chipRow}>
            {markets.map((m) => {
              const active = m.countryCode === market.countryCode;
              return (
                <Pressable
                  key={m.countryCode}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => onSelectMarket(m.countryCode)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? theme.surface3 : theme.surface2,
                      borderColor: active ? theme.borderStrong : 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      {
                        color: active ? theme.textHeading : theme.textBody,
                        fontWeight: active ? '700' : '600',
                      },
                    ]}
                  >
                    {active ? `✓ ${m.label}` : m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface1 }]}>
          <Text style={[styles.sectionTitle, { color: theme.textHeading }]}>Notifications</Text>
          <View style={styles.chipRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: session.notificationsEnabled }}
              onPress={onToggleNotifications}
              style={[
                styles.chip,
                {
                  backgroundColor: session.notificationsEnabled ? theme.surface3 : theme.surface2,
                  borderColor: session.notificationsEnabled ? theme.borderStrong : 'transparent',
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  {
                    color: session.notificationsEnabled ? theme.textHeading : theme.textBody,
                    fontWeight: session.notificationsEnabled ? '700' : '600',
                  },
                ]}
              >
                {session.notificationsEnabled ? '✓ Push alerts On' : 'Push alerts Off'}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface1 }]}>
          <Text style={[styles.sectionTitle, { color: theme.textHeading }]}>Account & Privacy</Text>
          <Text style={[styles.body, { color: theme.textBody }]}>
            {session.isAnonymous ? 'Anonymous guest' : 'Permanent account'}
          </Text>
          <Text style={[styles.caption, { color: theme.textMuted }]}>
            Age check: {session.ageConfirmed ? 'Confirmed' : 'Pending'} · App v{appVersion}
          </Text>

          <View style={styles.chipRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: session.ageConfirmed }}
              onPress={onConfirmAge}
              style={[
                styles.chip,
                {
                  backgroundColor: session.ageConfirmed ? theme.surface3 : theme.surface2,
                  borderColor: session.ageConfirmed ? theme.borderStrong : 'transparent',
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  {
                    color: session.ageConfirmed ? theme.textHeading : theme.textBody,
                    fontWeight: session.ageConfirmed ? '700' : '600',
                  },
                ]}
              >
                {session.ageConfirmed ? '✓ Age confirmed' : 'Confirm age gate'}
              </Text>
            </Pressable>

            {session.isAnonymous ? (
              <Pressable
                accessibilityRole="button"
                onPress={onUpgradeDemoAccount}
                style={[styles.chip, { backgroundColor: theme.surface2, borderColor: 'transparent' }]}
              >
                <Text style={[styles.chipText, { color: theme.textBody }]}>Upgrade account</Text>
              </Pressable>
            ) : null}

            <Pressable
              accessibilityRole="button"
              onPress={onDeleteDemoAccount}
              style={[styles.chip, { backgroundColor: theme.surface2, borderColor: 'transparent' }]}
            >
              <Text style={[styles.chipText, { color: theme.danger }]}>Delete account & data</Text>
            </Pressable>
          </View>
        </View>

        {__DEV__ ? (
          <View style={[styles.card, { backgroundColor: theme.surface1 }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: diagnosticsOpen }}
              onPress={() => setDiagnosticsOpen((open) => !open)}
              style={styles.diagnosticsToggle}
            >
              <Text style={[styles.sectionTitle, { color: theme.textHeading }]}>
                Developer diagnostics
              </Text>
              <Text style={[styles.caption, { color: theme.textMuted }]}>
                {diagnosticsOpen ? 'Hide' : `${recordedEvents.length} events`}
              </Text>
            </Pressable>
            {diagnosticsOpen
              ? recordedEvents.slice(0, 6).map((evt) => (
                  <Text
                    key={evt.id}
                    numberOfLines={1}
                    style={[styles.eventLine, { color: theme.textBody }]}
                  >
                    {evt.event_type} ({JSON.stringify(evt.metadata)})
                  </Text>
                ))
              : null}
          </View>
        ) : null}

        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel="Send Beta feedback"
          onPress={onOpenFeedback}
          style={[styles.primaryButton, { backgroundColor: theme.accentFill }]}
          pressedStyle={{ backgroundColor: theme.accentFillPressed }}
        >
          <Text style={[styles.primaryText, { color: theme.onAccentFill }]}>
            Send Beta Feedback
          </Text>
        </AnimatedPressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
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
  diagnosticsToggle: {
    minHeight: touch.min,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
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
  eventLine: {
    ...type.caption,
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
    borderWidth: 1.5,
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
