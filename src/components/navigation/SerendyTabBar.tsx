import type { TabListProps } from 'expo-router/ui';
import { useRouter } from 'expo-router';
import { useEffect, useState, type ComponentProps } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';

import { KeyboardEvents } from '@/lib/keyboard';
import { opacity, radius, space, touch, type, useTheme } from '@/theme';

export type SerendyTabBarProps = Omit<TabListProps, 'ref'> &
  Pick<ComponentProps<typeof View>, 'ref'> & {
    placement?: 'top' | 'bottom';
  };

/**
 * Custom TabList container for expo-router/ui.
 * Phone: calm bottom dock that hides while the keyboard is open.
 * Wide web: a single top bar with the wordmark and Settings.
 */
export function SerendyTabBar({
  children,
  style,
  ref,
  placement = 'bottom',
  ...props
}: SerendyTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const isTop = placement === 'top';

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

  if (!isTop && isKeyboardVisible) {
    return null;
  }

  return (
    <View
      ref={ref}
      {...props}
      style={[
        isTop ? styles.top : styles.bottom,
        {
          backgroundColor: theme.surface1,
          paddingTop: isTop ? Math.max(insets.top, space.md) : 10,
          paddingBottom: isTop ? space.sm : Math.max(insets.bottom, space.sm),
          paddingStart: Math.max(insets.left, space.lg),
          paddingEnd: Math.max(insets.right, space.lg),
        },
        style,
      ]}
    >
      {isTop ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Serendy home"
          onPress={() => router.push('/')}
          style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }]}
        >
          <Text style={[styles.brand, { color: theme.textHeading }]}>Serendy</Text>
        </Pressable>
      ) : null}

      <View style={[styles.inner, isTop ? styles.innerTop : null]}>{children}</View>

      {isTop ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Settings"
          onPress={() => router.push('/settings')}
          style={({ pressed }) => [
            styles.settingsButton,
            {
              backgroundColor: theme.surface2,
              transform: [{ scale: pressed ? opacity.pressedScale : 1 }],
            },
          ]}
        >
          <SymbolView
            name={{ ios: 'gearshape', android: 'settings', web: 'settings' }}
            size={20}
            tintColor={theme.textBody}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bottom: {
    paddingTop: 10,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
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
  innerTop: {
    flex: 1,
    width: undefined,
    maxWidth: 720,
    justifyContent: 'center',
    gap: space.xs,
  },
  brand: {
    ...type.title,
  },
  settingsButton: {
    width: touch.min,
    height: touch.min,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
