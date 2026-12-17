import * as WebBrowser from 'expo-web-browser';

/**
 * Opens a partner store URL safely in the in-app browser (preserving back return to Serendy).
 */
export async function openPartnerUrl(url: string): Promise<boolean> {
  if (!url) {
    return false;
  }
  try {
    await WebBrowser.openBrowserAsync(url);
    return true;
  } catch {
    return false;
  }
}
