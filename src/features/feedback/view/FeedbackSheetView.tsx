import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { FeedbackCategory, FeedbackViewModel } from '@/features/feedback/viewmodel/useFeedbackViewModel';
import { KeyboardAwareScrollView } from '@/lib/keyboard';
import { opacity, radius, space, touch, type, useTheme } from '@/theme';

const CATEGORIES: { key: FeedbackCategory; label: string }[] = [
  { key: 'bug', label: 'Bug' },
  { key: 'ux', label: 'Design / UX' },
  { key: 'catalog', label: 'Product Data' },
];

/** Presentational Beta Feedback FormSheet View (MB 5.13). */
export function FeedbackSheetView({
  category,
  message,
  sourceScreen,
  appVersion,
  submitted,
  onSelectCategory,
  onChangeMessage,
  onSubmit,
  onClose,
}: FeedbackViewModel) {
  const theme = useTheme();

  return (
    <KeyboardAwareScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.container, { backgroundColor: theme.surface1 }]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.textHeading }]}>Beta Feedback</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close feedback sheet"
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

      <Text style={[styles.metaCaption, { color: theme.textMuted }]}>
        Screen: {sourceScreen} · Version {appVersion}
      </Text>

      {submitted ? (
        <View style={styles.submittedBox}>
          <Text style={[styles.body, { color: theme.textBody }]}>
            Feedback recorded in demo mode. Thank you for helping shape Serendy.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={[styles.primaryButton, { backgroundColor: theme.accentFill }]}
          >
            <Text style={[styles.primaryText, { color: theme.onAccentFill }]}>Done</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.chipRow}>
            {CATEGORIES.map(({ key, label }) => {
              const active = category === key;
              return (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => onSelectCategory(key)}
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
                    {active ? `✓ ${label}` : label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <TextInput
            multiline
            numberOfLines={4}
            value={message}
            onChangeText={onChangeMessage}
            placeholder="Describe what happened or what could be improved..."
            placeholderTextColor={theme.textMuted}
            textAlignVertical="top"
            style={[
              styles.textarea,
              {
                backgroundColor: theme.surface2,
                borderColor: theme.borderStrong,
                color: theme.textBody,
              },
            ]}
          />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Submit feedback"
            onPress={onSubmit}
            style={({ pressed }) => [
              styles.primaryButton,
              {
                backgroundColor: pressed ? theme.accentFillPressed : theme.accentFill,
                transform: [{ scale: pressed ? opacity.pressedScale : 1 }],
              },
            ]}
          >
            <Text style={[styles.primaryText, { color: theme.onAccentFill }]}>Submit</Text>
          </Pressable>
        </>
      )}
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
  metaCaption: {
    ...type.caption,
  },
  closeBtn: {
    width: touch.min,
    height: touch.min,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: touch.gap,
  },
  chip: {
    minHeight: 36,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    ...type.label,
  },
  textarea: {
    minHeight: 112,
    borderRadius: radius.input,
    borderWidth: 1,
    padding: space.md,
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
  submittedBox: {
    gap: space.lg,
    paddingVertical: space.md,
  },
  body: {
    ...type.body,
  },
});
