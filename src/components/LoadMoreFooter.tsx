import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { space, useTheme } from '@/theme';

/**
 * Keyset/cursor pagination footer (UX audit #2). It renders only while more
 * results exist beyond the current page — with the local demo catalog `hasMore`
 * is always false, so it stays dormant until the backend `*_v1` RPCs are wired.
 */
export function LoadMoreFooter() {
  const theme = useTheme();

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel="Loading more results"
      style={styles.root}
    >
      <ActivityIndicator color={theme.textMuted} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    paddingVertical: space.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
