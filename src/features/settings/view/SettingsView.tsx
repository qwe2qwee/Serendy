import { SymbolView } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { SettingsViewModel } from '@/features/settings/viewmodel/useSettingsViewModel';
import { opacity, radius, space, touch, type, useTheme } from '@/theme';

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
            Market & Currency (MB 5.12)
          </Text>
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
                    { backgroundColor: active ? theme.accentFill : theme.surface2 },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? theme.onAccentFill : theme.textBody },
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
          <Text style={[styles.sectionTitle, { color: theme.textHeading }]}>
            Identity, Age & Notifications (MB 5.9, 5.14)
          </Text>
          <Text style={[styles.body, { color: theme.textBody }]}>
            Session: {session.isAnonymous ? 'Anonymous guest (authenticated role)' : 'Permanent account'}
          </Text>
          <Text style={[styles.caption, { color: theme.textMuted }]}>
            Age check: {session.ageConfirmed ? 'Confirmed' : 'Pending'} · App v{appVersion}
          </Text>

          <View style={styles.chipRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: session.notificationsEnabled }}
              onPress={onToggleNotifications}
              style={[
                styles.chip,
                {
                  backgroundColor: session.notificationsEnabled
                    ? theme.accentFill
                    : theme.surface2,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  {
                    color: session.notificationsEnabled
                      ? theme.onAccentFill
                      : theme.textBody,
                  },
                ]}
              >
                {session.notificationsEnabled ? '✓ Push alerts On' : 'Push alerts Off'}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: session.ageConfirmed }}
              onPress={onConfirmAge}
              style={[
                styles.chip,
                { backgroundColor: session.ageConfirmed ? theme.accentFill : theme.surface2 },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: session.ageConfirmed ? theme.onAccentFill : theme.textBody },
                ]}
              >
                {session.ageConfirmed ? '✓ Age confirmed' : 'Confirm age gate'}
              </Text>
            </Pressable>

            {session.isAnonymous ? (
              <Pressable
                accessibilityRole="button"
                onPress={onUpgradeDemoAccount}
                style={[styles.chip, { backgroundColor: theme.surface2 }]}
              >
                <Text style={[styles.chipText, { color: theme.textBody }]}>
                  Upgrade account (Demo)
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              accessibilityRole="button"
              onPress={onDeleteDemoAccount}
              style={[styles.chip, { backgroundColor: theme.surface2 }]}
            >
              <Text style={[styles.chipText, { color: theme.danger }]}>
                Delete account & data (Demo)
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface1 }]}>
          <Text style={[styles.sectionTitle, { color: theme.textHeading }]}>
            Session Analytics Log ({recordedEvents.length})
          </Text>
          <Text style={[styles.caption, { color: theme.textMuted }]}>
            Validates MB 10.1 event tracking before Supabase ingest_events_v1.
          </Text>
          {recordedEvents.slice(0, 6).map((evt) => (
            <Text key={evt.id} numberOfLines={1} style={[styles.eventLine, { color: theme.textBody }]}>
              • {evt.event_type} ({JSON.stringify(evt.metadata)})
            </Text>
          ))}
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
