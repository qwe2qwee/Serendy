import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeProvider as NavigationThemeProvider } from 'expo-router';
import * as SystemUI from 'expo-system-ui';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useColorScheme } from 'react-native';

import {
  themes,
  toNavigationTheme,
  type ResolvedColorScheme,
  type Theme,
  type ThemeMode,
} from '@/theme/tokens';

interface ThemeContextValue {
  mode: ThemeMode;
  resolvedScheme: ResolvedColorScheme;
  theme: Theme;
  setMode: (nextMode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const THEME_MODE_STORAGE_KEY = 'serendy.theme.mode';
const THEME_MODES: readonly ThemeMode[] = ['system', 'dark', 'light'];

function isThemeMode(value: string | null): value is ThemeMode {
  return value !== null && (THEME_MODES as readonly string[]).includes(value);
}

interface AppThemeProviderProps {
  children: ReactNode;
  initialMode?: ThemeMode;
}

/**
 * Provides dark-first Serendy theme tokens with system + manual override support
 * and synchronizes React Navigation + SystemUI root background colors.
 */
export function AppThemeProvider({ children, initialMode = 'system' }: AppThemeProviderProps) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>(initialMode);
  const [hydrated, setHydrated] = useState(false);

  const resolvedScheme: ResolvedColorScheme = useMemo(() => {
    if (mode === 'light' || mode === 'dark') {
      return mode;
    }
    // Dark-first: any value other than 'light' (including null/unspecified) resolves to dark
    return systemScheme === 'light' ? 'light' : 'dark';
  }, [mode, systemScheme]);

  const theme = themes[resolvedScheme];
  const navigationTheme = useMemo(
    () => toNavigationTheme(resolvedScheme, theme),
    [resolvedScheme, theme],
  );

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.bg).catch(() => {
      // Ignore on environments where root background sync is unsupported
    });
  }, [theme.bg]);

  // Restore the persisted choice before the first paint so the theme never flashes.
  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(THEME_MODE_STORAGE_KEY)
      .then((stored) => {
        if (active && isThemeMode(stored)) {
          setModeState(stored);
        }
      })
      .catch(() => {
        // Ignore storage failures; keep the dark-first default.
      })
      .finally(() => {
        if (active) {
          setHydrated(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const setMode = useCallback((nextMode: ThemeMode) => {
    setModeState(nextMode);
    void AsyncStorage.setItem(THEME_MODE_STORAGE_KEY, nextMode).catch(() => {
      // Ignore storage failures; the in-memory choice still applies this session.
    });
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ mode, resolvedScheme, theme, setMode }),
    [mode, resolvedScheme, theme, setMode],
  );

  return (
    <ThemeContext.Provider value={value}>
      <NavigationThemeProvider value={navigationTheme}>
        {hydrated ? children : null}
      </NavigationThemeProvider>
    </ThemeContext.Provider>
  );
}

/** Returns the active semantic color tokens (safe fallback to dark if outside provider). */
export function useTheme(): Theme {
  const ctx = useContext(ThemeContext);
  return ctx ? ctx.theme : themes.dark;
}

/** Returns full theme controller state (mode, resolvedScheme, theme, setMode). */
export function useThemeController(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useThemeController must be used inside AppThemeProvider');
  }
  return ctx;
}
