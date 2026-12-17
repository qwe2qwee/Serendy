import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import {
  SUPPORTED_MARKETS,
  type MarketCountry,
  type MarketOption,
} from '@/features/catalog/model/demoCatalog';
import { useDemoCatalog, type DemoSessionState } from '@/features/catalog/model/demoCatalogStore';
import {
  getAppVersion,
  getRecordedEvents,
  subscribeAnalytics,
  type RecordedAnalyticsEvent,
} from '@/lib/analytics';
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
  market: MarketOption;
  markets: MarketOption[];
  session: DemoSessionState;
  appVersion: string;
  recordedEvents: readonly RecordedAnalyticsEvent[];
  onSelectThemeMode: (mode: ThemeMode) => void;
  onSelectMarket: (country: MarketCountry) => void;
  onToggleNotifications: () => void;
  onConfirmAge: () => void;
  onUpgradeDemoAccount: () => void;
  onDeleteDemoAccount: () => void;
  onOpenFeedback: () => void;
  onBack: () => void;
}

/** ViewModel for Settings, Localization, Identity, Privacy & Analytics preview (MB 5.9, 5.12, 5.14, 8.1). */
export function useSettingsViewModel(): SettingsViewModel {
  const router = useRouter();
  const { mode, resolvedScheme, setMode } = useThemeController();
  const {
    market,
    session,
    setMarketCountry,
    toggleNotifications,
    confirmAge,
    upgradeDemoAccount,
    resetDemoAccount,
  } = useDemoCatalog();
  const [recordedEvents, setRecordedEvents] = useState<readonly RecordedAnalyticsEvent[]>(() =>
    getRecordedEvents(),
  );

  useEffect(() => {
    return subscribeAnalytics(() => {
      setRecordedEvents([...getRecordedEvents()]);
    });
  }, []);

  const onOpenFeedback = useCallback(() => {
    router.push({ pathname: '/feedback', params: { screen: 'settings' } });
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
    market,
    markets: SUPPORTED_MARKETS,
    session,
    appVersion: getAppVersion(),
    recordedEvents,
    onSelectThemeMode: setMode,
    onSelectMarket: setMarketCountry,
    onToggleNotifications: toggleNotifications,
    onConfirmAge: confirmAge,
    onUpgradeDemoAccount: upgradeDemoAccount,
    onDeleteDemoAccount: resetDemoAccount,
    onOpenFeedback,
    onBack,
  };
}
