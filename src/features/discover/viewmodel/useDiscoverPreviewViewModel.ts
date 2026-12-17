import { useCallback, useMemo } from 'react';

import type { DiscoverUiState, ThemeOption } from '@/features/discover/model/discoverTypes';
import { useThemeController, type ResolvedColorScheme, type ThemeMode } from '@/theme';

const THEME_OPTIONS: ThemeOption[] = [
  { mode: 'system', label: 'System' },
  { mode: 'dark', label: 'Dark' },
  { mode: 'light', label: 'Light' },
];

export interface DiscoverPreviewViewModel {
  uiState: DiscoverUiState;
  themeMode: ThemeMode;
  resolvedScheme: ResolvedColorScheme;
  onSelectThemeMode: (mode: ThemeMode) => void;
}

/**
 * ViewModel for the clean Serendy foundation screen.
 * Separates UI state, theme options, and commands from the presentational View.
 */
export function useDiscoverPreviewViewModel(): DiscoverPreviewViewModel {
  const { mode, resolvedScheme, setMode } = useThemeController();

  const uiState = useMemo<DiscoverUiState>(
    () => ({
      status: 'ready',
      title: 'Serendy',
      subtitle: 'Discovery first, purchase at the partner. Clean MVVM + Expo SDK 58 foundation.',
      themeOptions: THEME_OPTIONS,
    }),
    [],
  );

  const onSelectThemeMode = useCallback(
    (nextMode: ThemeMode) => {
      setMode(nextMode);
    },
    [setMode],
  );

  return {
    uiState,
    themeMode: mode,
    resolvedScheme,
    onSelectThemeMode,
  };
}
