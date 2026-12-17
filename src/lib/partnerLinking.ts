import * as WebBrowser from 'expo-web-browser';

/** Checks that an outbound partner link uses a safe web protocol. */
export function isSafePartnerUrl(rawUrl: string): boolean {
  if (!rawUrl) {
    return false;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:') {
      return true;
    }
    return __DEV__ && parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Opens a verified partner store URL safely in the in-app browser
 * (preserving back return to Serendy).
 */
export async function openPartnerUrl(url: string): Promise<boolean> {
  if (!isSafePartnerUrl(url)) {
    return false;
  }
  try {
    await WebBrowser.openBrowserAsync(url);
    return true;
  } catch {
    return false;
  }
}
