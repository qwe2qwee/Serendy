import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import type { VoiceStatus, VoiceViewModel } from '@/features/voice/viewmodel/useVoiceViewModel';
import { KeyboardAwareScrollView } from '@/lib/keyboard';
import { opacity, radius, space, touch, type, useTheme } from '@/theme';

const WAVEFORM_HEIGHTS = [10, 20, 32, 22, 36, 18, 28, 14, 30, 16];

const ERROR_STATES: Record<
  Exclude<VoiceStatus, 'idle' | 'recording' | 'review'>,
  {
    title: string;
    message: string;
    actionLabel: string;
    iosIcon: Extract<SymbolViewProps['name'], string>;
    androidIcon: NonNullable<Extract<SymbolViewProps['name'], { android?: unknown }>['android']>;
  }
> = {
  permission_denied: {
    title: 'Microphone access needed',
    message: 'Enable microphone permission in system settings to use voice search.',
    actionLabel: 'Back to text search',
    iosIcon: 'mic.slash',
    androidIcon: 'mic_off',
  },
  no_speech: {
    title: 'No speech detected',
    message: 'We did not hear anything. Tap below and speak clearly.',
    actionLabel: 'Try again',
    iosIcon: 'mic',
    androidIcon: 'mic',
  },
  cancelled: {
    title: 'Recording cancelled',
    message: 'Voice capture was cancelled before completion.',
    actionLabel: 'Record again',
    iosIcon: 'xmark',
    androidIcon: 'close',
  },
  failed: {
    title: 'Transcription failed',
    message: 'Could not convert speech to text right now.',
    actionLabel: 'Retry voice',
    iosIcon: 'exclamationmark.triangle',
    androidIcon: 'error_outline',
  },
  unsupported_language: {
    title: 'Unsupported language',
    message: 'Try speaking in English, French, German, Dutch, or switch to text search.',
    actionLabel: 'Switch to text',
    iosIcon: 'globe',
    androidIcon: 'translate',
  },
  offline: {
    title: 'Network unavailable',
    message: 'Speech transcription requires an active internet connection.',
    actionLabel: 'Retry',
    iosIcon: 'wifi.slash',
    androidIcon: 'wifi_off',
  },
};

const DEMO_SIM_BUTTONS: { key: VoiceStatus; label: string }[] = [
  { key: 'permission_denied', label: 'Denied' },
  { key: 'no_speech', label: 'No speech' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'failed', label: 'Failed' },
  { key: 'unsupported_language', label: 'Language' },
  { key: 'offline', label: 'Offline' },
];

/** Presentational Voice Input Sheet View covering all 6 states (MB 5.5, DI 6.5 & 11.3). */
export function VoiceSheetView({
  status,
  transcript,
  onChangeTranscript,
  onToggleDemoRecording,
  onSimulateState,
  onResetToIdle,
  onSubmitSearch,
  onClose,
}: VoiceViewModel) {
  const theme = useTheme();
  const errorInfo =
    status !== 'idle' && status !== 'recording' && status !== 'review'
      ? ERROR_STATES[status]
      : null;

  return (
    <KeyboardAwareScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.container, { backgroundColor: theme.surface1 }]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.textHeading }]}>Voice Search</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close voice sheet"
          onPress={onClose}
          style={[styles.closeBtn, { backgroundColor: theme.surface2 }]}
        >
          <SymbolView
            name={{ ios: 'xmark', android: 'close', web: 'close' }}
            size={18}
            tintColor={theme.textBody}
          />
        </Pressable>
      </View>

      {errorInfo ? (
        <View style={[styles.errorCard, { backgroundColor: theme.surface2 }]}>
          <SymbolView
            name={{
              ios: errorInfo.iosIcon,
              android: errorInfo.androidIcon,
              web: errorInfo.androidIcon,
            }}
            size={32}
            tintColor={theme.danger}
          />
          <Text style={[styles.errorTitle, { color: theme.danger }]}>{errorInfo.title}</Text>
          <Text style={[styles.caption, { color: theme.textBody }]}>{errorInfo.message}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={
              status === 'permission_denied' || status === 'unsupported_language'
                ? onSubmitSearch
                : onResetToIdle
            }
            style={[styles.primaryButton, styles.fullWidth, { backgroundColor: theme.accentFill }]}
          >
            <Text style={[styles.primaryText, { color: theme.onAccentFill }]}>
              {errorInfo.actionLabel}
            </Text>
          </Pressable>
        </View>
      ) : (
        <>
          <Text style={[styles.caption, { color: theme.textMuted }]}>
            {status === 'recording'
              ? 'Listening (demo)... tap Stop to preview editable transcript.'
              : 'Tap the microphone to simulate speech-to-text, then review and search.'}
          </Text>

          {status === 'recording' ? (
            <View style={styles.waveform}>
              {WAVEFORM_HEIGHTS.map((height, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.waveBar,
                    { height, backgroundColor: theme.accentText },
                  ]}
                />
              ))}
            </View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={status === 'recording' ? 'Stop recording' : 'Start recording'}
            onPress={onToggleDemoRecording}
            style={({ pressed }) => [
              styles.micCircle,
              {
                backgroundColor: status === 'recording' ? theme.danger : theme.accentFill,
                transform: [{ scale: pressed ? opacity.pressedScale : 1 }],
              },
            ]}
          >
            <SymbolView
              name={
                status === 'recording'
                  ? { ios: 'mic.fill', android: 'mic', web: 'mic' }
                  : { ios: 'mic', android: 'mic', web: 'mic' }
              }
              size={28}
              tintColor={status === 'recording' ? theme.textHeading : theme.onAccentFill}
            />
          </Pressable>

          <TextInput
            value={transcript}
            onChangeText={onChangeTranscript}
            placeholder="Transcript appears here for review..."
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              {
                backgroundColor: theme.surface2,
                borderColor: theme.borderStrong,
                color: theme.textBody,
              },
            ]}
          />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Search transcript"
            onPress={onSubmitSearch}
            style={({ pressed }) => [
              styles.primaryButton,
              {
                backgroundColor: pressed ? theme.accentFillPressed : theme.accentFill,
                transform: [{ scale: pressed ? opacity.pressedScale : 1 }],
              },
            ]}
          >
            <Text style={[styles.primaryText, { color: theme.onAccentFill }]}>Search</Text>
          </Pressable>
        </>
      )}

      <View style={styles.simSection}>
        <Text style={[styles.simLabel, { color: theme.textMuted }]}>
          Demo error state checks (MB 5.5):
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.simRow}>
          {DEMO_SIM_BUTTONS.map(({ key, label }) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              onPress={() => onSimulateState(key)}
              style={[styles.simChip, { backgroundColor: theme.surface2 }]}
            >
              <Text style={[styles.simChipText, { color: theme.textMuted }]}>{label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: space.xl,
    gap: space.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...type.title,
  },
  closeBtn: {
    width: touch.min,
    height: touch.min,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  caption: {
    ...type.body,
    textAlign: 'center',
  },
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
  micCircle: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    minHeight: touch.min,
    borderRadius: radius.input,
    borderWidth: 1,
    paddingHorizontal: space.md,
    ...type.body,
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
  },
  fullWidth: {
    width: '100%',
  },
  primaryText: {
    ...type.label,
  },
  errorCard: {
    borderRadius: radius.card,
    padding: space.xl,
    alignItems: 'center',
    gap: space.md,
  },
  errorTitle: {
    ...type.headline,
  },
  simSection: {
    marginTop: space.sm,
    gap: space.xs,
  },
  simLabel: {
    ...type.caption,
  },
  simRow: {
    gap: space.xs,
  },
  simChip: {
    minHeight: 36,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  simChipText: {
    ...type.caption,
    fontWeight: '600',
  },
});
