import type { TabListProps } from 'expo-router/ui';
import { useEffect, useState, type ComponentProps } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { KeyboardEvents } from '@/lib/keyboard';
import { space, touch, useTheme } from '@/theme';

export type SerendyTabBarProps = Omit<TabListProps, 'ref'> &
  Pick<ComponentProps<typeof View>, 'ref'>;

/**
 * Custom TabList container for expo-router/ui.
 * Handles bottom safe-area insets explicitly (required by TabList asChild)
 * and hides automatically while the software keyboard is open on mobile.
 */
export function SerendyTabBar({ children, style, ref, ...props }: SerendyTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') {
      return;
    }

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = KeyboardEvents.addListener(showEvent, () => setIsKeyboardVisible(true));
    const hideSub = KeyboardEvents.addListener(hideEvent, () => setIsKeyboardVisible(false));

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  if (isKeyboardVisible) {
    return null;
  }

  return (
    <View
      ref={ref}
      {...props}
      style={[
        styles.wrapper,
        {
          backgroundColor: theme.surface1,
          borderTopColor: theme.divider,
          paddingBottom: Math.max(insets.bottom, space.sm),
          paddingStart: Math.max(insets.left, space.md),
          paddingEnd: Math.max(insets.right, space.md),
        },
        style,
      ]}
    >
      <View style={styles.inner}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: space.sm,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: touch.gap,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
});
