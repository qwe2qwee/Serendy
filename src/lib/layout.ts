import { Platform, useWindowDimensions } from 'react-native';

import { space } from '@/theme/tokens';

export const WIDE_WEB_BREAKPOINT = 768;

/** True on a wide web viewport, where the phone tab bar becomes a top nav. */
export function useIsWideWeb(): boolean {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= WIDE_WEB_BREAKPOINT;
}

/**
 * Content side gutter: 16 on phones (DI 5, Screen side margin),
 * 24 on a wide web viewport so long lines and two-column layouts can breathe.
 */
export function useContentGutter(): number {
  return useIsWideWeb() ? space.xl : space.lg;
}
