import type { TabTriggerSlotProps } from 'expo-router/ui';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { opacity, radius, space, touch, type, useTheme, useThemeController } from '@/theme';

export interface SerendyTabIconConfig {
  iosDefault: Extract<SymbolViewProps['name'], string>;
  iosSelected: Extract<SymbolViewProps['name'], string>;
  androidDefault: NonNullable<Extract<SymbolViewProps['name'], { android?: unknown }>['android']>;
  androidSelected: NonNullable<Extract<SymbolViewProps['name'], { android?: unknown }>['android']>;
}

export type SerendyTabButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & {
    label: string;
    icon: SerendyTabIconConfig;
    badgeCount?: number;
  };

/**
 * Custom headless tab trigger button for expo-router/ui.
 * Enforces Serendy DI 6.4 contrast rules:
 * - Dark mode: Lime (#C8FF3D) icon + label inside subtle limeTint pill
 * - Light mode: Black (#000000) pill with Lime (#C8FF3D) icon + label
 */
export function SerendyTabButton({
  label,
  icon,
  badgeCount,
  isFocused = false,
  ref,
  ...props
}: SerendyTabButtonProps) {
  const theme = useTheme();
  const { resolvedScheme } = useThemeController();

  const activePillBg = resolvedScheme === 'light' ? theme.accentFill : theme.limeTint;
  const activeContentColor = resolvedScheme === 'light' ? theme.onAccentFill : theme.accentText;
  const contentColor = isFocused ? activeContentColor : theme.textMuted;

  return (
    <Pressable
      ref={ref}
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={badgeCount ? `${label}, ${badgeCount} saved` : label}
      style={({ pressed }) => [
        styles.trigger,
        {
          backgroundColor: isFocused ? activePillBg : 'transparent',
          transform: [{ scale: pressed ? opacity.pressedScale : 1 }],
        },
      ]}
    >
      <View style={styles.iconWrapper}>
        <SymbolView
          name={{
            ios: isFocused ? icon.iosSelected : icon.iosDefault,
            android: isFocused ? icon.androidSelected : icon.androidDefault,
            web: isFocused ? icon.androidSelected : icon.androidDefault,
          }}
          size={20}
          tintColor={contentColor}
          weight={isFocused ? 'semibold' : 'regular'}
        />
        {badgeCount && badgeCount > 0 ? (
          <View
            style={[
              styles.badge,
              { backgroundColor: theme.accentFill, borderColor: theme.surface1 },
            ]}
          >
            <Text style={[styles.badgeText, { color: theme.onAccentFill }]}>
              {badgeCount > 99 ? '99+' : badgeCount}
            </Text>
          </View>
        ) : null}
      </View>

      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={1.2}
        style={[
          styles.label,
          {
            color: contentColor,
            fontWeight: isFocused ? '600' : '400',
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flex: 1,
    minHeight: touch.min,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: space.xs,
    paddingHorizontal: space.sm,
    gap: 2,
  },
  iconWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    end: -12,
    minWidth: 16,
    height: 16,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '700',
  },
  label: {
    ...type.caption,
  },
});
