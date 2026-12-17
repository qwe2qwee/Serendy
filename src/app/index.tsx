import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { radius, space, type, useTheme } from '@/theme/tokens';

export default function DiscoverPlaceholderScreen() {
  const theme = useTheme();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.card, { backgroundColor: theme.surface1 }]}>
        <View style={[styles.badge, { backgroundColor: theme.accentFill }]}>
          <Text style={[styles.badgeText, { color: theme.onAccentFill }]}>
            SERENDY · SDK 58
          </Text>
        </View>
        <Text style={[styles.title, { color: theme.textHeading }]}>
          Product Discovery
        </Text>
        <Text style={[styles.subtitle, { color: theme.textBody }]}>
          Clean Expo SDK 58 foundation is ready. Start building Phase 1 (Discover Feed) from src/app/index.tsx.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xl,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: radius.card,
    padding: space.xl,
    gap: space.md,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
  badgeText: {
    ...type.label,
  },
  title: {
    ...type.display,
  },
  subtitle: {
    ...type.body,
  },
});
