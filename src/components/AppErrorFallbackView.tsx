import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { opacity, radius, space, touch, type, useTheme } from '@/theme';

interface AppErrorFallbackViewProps {
  title?: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** Pure presentational error fallback aligned with Serendy Design Identity. */
export function AppErrorFallbackView({
  title = 'Something went wrong',
  message,
  actionLabel = 'Try again',
  onAction,
}: AppErrorFallbackViewProps) {
  const theme = useTheme();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.card, { backgroundColor: theme.surface1 }]}>
        <Text style={[styles.title, { color: theme.danger }]} accessibilityRole="header">
          {title}
        </Text>
        <Text style={[styles.message, { color: theme.textBody }]}>{message}</Text>

        {onAction ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
            onPress={onAction}
            style={({ pressed }) => [
              styles.button,
              {
                backgroundColor: pressed ? theme.accentFillPressed : theme.accentFill,
                transform: [{ scale: pressed ? opacity.pressedScale : 1 }],
              },
            ]}
          >
            <Text style={[styles.buttonText, { color: theme.onAccentFill }]}>{actionLabel}</Text>
          </Pressable>
        ) : null}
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
  title: {
    ...type.title,
  },
  message: {
    ...type.body,
  },
  button: {
    minHeight: touch.min,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    marginTop: space.sm,
  },
  buttonText: {
    ...type.label,
  },
});
