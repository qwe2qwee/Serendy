import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppErrorFallbackView } from '@/components/AppErrorFallbackView';
import { DemoCatalogProvider } from '@/features/catalog/model/demoCatalogStore';
import { getAnalyticsSessionId, getAppVersion, trackEvent } from '@/lib/analytics';
import { DEFAULT_APP_CONFIG, isAppUpgradeRequired } from '@/lib/appConfig';
import { AppKeyboardProvider } from '@/lib/keyboard';
import { AppThemeProvider, useTheme, useThemeController } from '@/theme';

SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 300, fade: true });

/** Expo Router root ErrorBoundary delegating UI to AppErrorFallbackView. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  trackEvent('app_error', {
    screen: 'root',
    error_code: error.name || 'UNKNOWN_ERROR',
    app_version: getAppVersion(),
  });

  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <AppErrorFallbackView message={error.message} onAction={retry} />
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}

function RootNavigator() {
  const theme = useTheme();
  const { resolvedScheme } = useThemeController();
  const openedTracked = useRef(false);
  const upgradeRequired = isAppUpgradeRequired(DEFAULT_APP_CONFIG.minSupportedAppVersion);

  useEffect(() => {
    SplashScreen.hideAsync();
    if (!openedTracked.current) {
      openedTracked.current = true;
      trackEvent('app_open', {
        session_id: getAnalyticsSessionId(),
        app_version: getAppVersion(),
      });
    }
  }, []);

  if (upgradeRequired) {
    return (
      <AppErrorFallbackView
        title="Update required"
        message={`Please update Serendy to v${DEFAULT_APP_CONFIG.minSupportedAppVersion} or newer to continue.`}
      />
    );
  }

  return (
    <GestureHandlerRootView style={[styles.root, { backgroundColor: theme.bg }]}>
      <StatusBar style={resolvedScheme === 'light' ? 'dark' : 'light'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="product/[id]" />
        <Stack.Screen name="settings" />
        <Stack.Screen
          name="voice"
          options={{
            presentation: 'formSheet',
            sheetGrabberVisible: true,
            sheetAllowedDetents: [0.5, 0.75],
            contentStyle: { backgroundColor: theme.surface1 },
          }}
        />
        <Stack.Screen
          name="feedback"
          options={{
            presentation: 'formSheet',
            sheetGrabberVisible: true,
            sheetAllowedDetents: [0.65],
            contentStyle: { backgroundColor: theme.surface1 },
          }}
        />
      </Stack>
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <AppKeyboardProvider>
          <DemoCatalogProvider>
            <RootNavigator />
          </DemoCatalogProvider>
        </AppKeyboardProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
