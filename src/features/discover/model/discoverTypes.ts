import type { ThemeMode } from '@/theme';

export interface ThemeOption {
  mode: ThemeMode;
  label: string;
}

export type DiscoverUiState =
  | { status: 'loading' }
  | { status: 'ready'; title: string; subtitle: string; themeOptions: ThemeOption[] }
  | { status: 'empty'; message: string }
  | { status: 'error'; code: string }
  | { status: 'unavailable'; reason: string };
