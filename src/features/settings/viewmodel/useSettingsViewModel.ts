import { useRouter } from 'expo-router';
import { useCallback } from 'react';

import { useThemeController, type ResolvedColorScheme, type ThemeMode } from '@/theme';

export interface ThemeOption {
  mode: ThemeMode;
  label: string;
}

const THEME_OPTIONS: ThemeOption[] = [
  { mode: 'system', label: 'System' },
  { mode: 'dark', label: 'Dark' },
  { mode: 'light', label: 'Light' },
];

export interface SettingsViewModel {
  themeMode: ThemeMode;
  resolvedScheme: ResolvedColorScheme;
  themeOptions: ThemeOption[];
  onSelectThemeMode: (mode: ThemeMode) => void;
  onOpenFeedback: () => void;
  onBack: () => void;
}

/** ViewModel for Settings & Privacy (MB 5.9, 5.12, 5.14). */
export function useSettingsViewModel(): SettingsViewModel {
  const router = useRouter();
  const { mode, resolvedScheme, setMode } = useThemeController();

  const onOpenFeedback = useCallback(() => {
    router.push('/feedback');
  }, [router]);

  const onBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }, [router]);

  return {
    themeMode: mode,
    resolvedScheme,
    themeOptions: THEME_OPTIONS,
    onSelectThemeMode: setMode,
    onOpenFeedback,
    onBack,
  };
}
