// Serendy Design Tokens v1.0 (from Docs/Serendy_Design_Identity_AR_v1_0.md)
import { DarkTheme, DefaultTheme, type Theme as NavigationTheme } from 'expo-router';

export const brand = {
  lime: '#C8FF3D',
  slate: '#E2E8F0',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export type ThemeMode = 'system' | 'dark' | 'light';
export type ResolvedColorScheme = 'dark' | 'light';

const dark = {
  bg: '#000000',
  surface1: '#101011',
  surface2: '#202022',
  surface3: '#2D2E30',
  textHeading: '#FFFFFF',
  textBody: '#E2E8F0',
  textMuted: '#94A3B8',
  accentFill: '#C8FF3D',
  onAccentFill: '#000000',
  accentFillPressed: '#AAD934',
  accentText: '#C8FF3D',
  accentOnImage: '#C8FF3D',
  limeDim: '#8CB22B',
  limeTint: '#181F07',
  focusRing: '#C8FF3D',
  borderStrong: '#64748B',
  divider: '#2D2E30',
  danger: '#FF5A5F',
  scrim: 'rgba(0,0,0,0.75)',
  overlay: 'rgba(0,0,0,0.6)',
};

export type Theme = Record<keyof typeof dark, string>;

const light: Theme = {
  bg: '#FFFFFF',
  surface1: '#F0F4F8',
  surface2: '#E2E8F0',
  surface3: '#CBD1D8',
  textHeading: '#000000',
  textBody: '#000000',
  textMuted: '#475569',
  accentFill: '#000000', // Light mode: active = black fill with Lime content
  onAccentFill: '#C8FF3D',
  accentFillPressed: '#262626',
  accentText: '#000000', // Never use Lime as text on White or Slate
  accentOnImage: '#C8FF3D', // Over dark scrim only
  limeDim: '#8CB22B',
  limeTint: '#F1FFCE',
  focusRing: '#000000',
  borderStrong: '#64748B',
  divider: '#E2E8F0',
  danger: '#B42318',
  scrim: 'rgba(0,0,0,0.75)',
  overlay: 'rgba(0,0,0,0.6)',
};

export const themes = { dark, light } as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { input: 12, button: 16, card: 24, pill: 999 } as const;
export const touch = { min: 48, gap: 8 } as const;
export const opacity = { disabled: 0.5, pressedScale: 0.97 } as const;
export const scrim = {
  stops: ['transparent', 'rgba(0,0,0,0.35)', 'rgba(0,0,0,0.75)'] as const,
  locations: [0, 0.5, 1] as const,
  coverageRatio: 0.45,
} as const;

/** Controls that sit on product photography. Same in both schemes. */
export const imageChrome = {
  saveFill: 'rgba(0,0,0,0.4)',
} as const;

export const type = {
  display: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  headline: { fontSize: 17, lineHeight: 24, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' },
  bodyArabic: { fontSize: 15, lineHeight: 26, fontWeight: '400' },
  price: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
    fontVariant: ['tabular-nums'] as ['tabular-nums'],
  },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
} as const;

/** Maps resolved Serendy scheme + tokens to React Navigation / Expo Router Theme. */
export function toNavigationTheme(scheme: ResolvedColorScheme, theme: Theme): NavigationTheme {
  const base = scheme === 'light' ? DefaultTheme : DarkTheme;
  return {
    ...base,
    dark: scheme === 'dark',
    colors: {
      ...base.colors,
      primary: theme.accentFill,
      background: theme.bg,
      card: theme.surface1,
      text: theme.textBody,
      border: theme.divider,
      notification: theme.danger,
    },
  };
}
