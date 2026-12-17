import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { VoiceViewModel } from '@/features/voice/viewmodel/useVoiceViewModel';
import { KeyboardAwareScrollView } from '@/lib/keyboard';
import { opacity, radius, space, touch, type, useTheme } from '@/theme';

/** Presentational Voice Input Sheet View (DI 6.5 & 11.3). */
export function VoiceSheetView({
  status,
  transcript,
  onChangeTranscript,
  onStartDemoRecording,
  onSubmitSearch,
  onClose,
}: VoiceViewModel) {
  const theme = useTheme();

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

      <Text style={[styles.caption, { color: theme.textMuted }]}>
        {status === 'recording'
          ? 'Listening (demo)... tap Stop to preview editable transcript.'
          : 'Tap the microphone to simulate speech-to-text, then edit or search.'}
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={status === 'recording' ? 'Stop recording' : 'Start recording'}
        onPress={onStartDemoRecording}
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
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: space.xl,
    gap: space.lg,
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
  },
  primaryText: {
    ...type.label,
  },
});
