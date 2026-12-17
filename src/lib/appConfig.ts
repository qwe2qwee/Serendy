import { getAppVersion } from '@/lib/analytics';

/** Remote config & kill-switch contract aligned with Backend Blueprint 6.1. */
export interface AppConfig {
  minSupportedAppVersion: string;
  features: {
    assistantEnabled: boolean;
    voiceEnabled: boolean;
    imageSearchEnabled: boolean;
  };
}

export const DEFAULT_APP_CONFIG: AppConfig = {
  minSupportedAppVersion: '1.0.0',
  features: {
    assistantEnabled: true,
    voiceEnabled: true,
    imageSearchEnabled: false,
  },
};

function parseSemver(version: string): [number, number, number] {
  const parts = version.split('.').map((n) => Number.parseInt(n, 10) || 0);
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
}

/** Checks if the running app version meets `min_supported_app_version` (BB 6.1 / 6.5). */
export function isAppUpgradeRequired(
  minVersion: string = DEFAULT_APP_CONFIG.minSupportedAppVersion,
  currentVersion: string = getAppVersion(),
): boolean {
  const [minMaj, minMin, minPat] = parseSemver(minVersion);
  const [curMaj, curMin, curPat] = parseSemver(currentVersion);
  if (curMaj !== minMaj) return curMaj < minMaj;
  if (curMin !== minMin) return curMin < minMin;
  return curPat < minPat;
}
