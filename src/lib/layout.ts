import { Platform, useWindowDimensions } from 'react-native';

export const WIDE_WEB_BREAKPOINT = 768;

/** True on a wide web viewport, where the phone tab bar becomes a top nav. */
export function useIsWideWeb(): boolean {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= WIDE_WEB_BREAKPOINT;
}
