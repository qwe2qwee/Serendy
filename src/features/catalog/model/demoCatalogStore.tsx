import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';

import {
  DEMO_CATALOG,
  DEMO_FRESHNESS_TTL_MS,
  SUPPORTED_MARKETS,
  type DemoProductDetailDto,
  type MarketCountry,
  type MarketOption,
} from '@/features/catalog/model/demoCatalog';
import {
  resolveCatalogImage,
  type CatalogImageSource,
} from '@/features/catalog/model/demoImages';
import { mapFeedCardDtoToDomain } from '@/features/discover/model/discoverMapper';
import { trackEvent } from '@/lib/analytics';
import { playSfx } from '@/lib/sfx';
import { haptic } from '@/theme';
import type { AvailabilityStatus, FeedCardItem } from '@/types/product';

export interface DemoProductDetail extends FeedCardItem {
  description: string;
  category: string;
  countryCode: MarketCountry;
  affiliateUrl: string;
  galleryUrls: string[];
  imageSource: CatalogImageSource | null;
  gallerySources: (CatalogImageSource | null)[];
  variants: {
    id: string;
    label: string;
    availabilityStatus: AvailabilityStatus;
  }[];
  isDemo: true;
}

export interface DemoSessionState {
  isAnonymous: boolean;
  ageConfirmed: boolean;
  notificationsEnabled: boolean;
  onboardingHintSeen: boolean;
}

interface DemoCatalogContextValue {
  items: DemoProductDetail[];
  feedItems: DemoProductDetail[];
  savedIds: Set<string>;
  /** Saved product ids ordered by most recently saved first (DI 11 / MB 5.8). */
  savedOrder: string[];
  /** Discover deck cursor index, persisted so the feed resumes the same card instead of resetting (MB 5.2). */
  feedCursorIndex: number;
  setFeedCursorIndex: Dispatch<SetStateAction<number>>;
  /** Saved grid scroll offset, persisted so the two-column grid resumes where it was left (MB 5.2). */
  savedScrollOffset: number;
  setSavedScrollOffset: Dispatch<SetStateAction<number>>;
  market: MarketOption;
  session: DemoSessionState;
  setMarketCountry: (country: MarketCountry) => void;
  toggleSave: (productId: string) => boolean;
  setSaved: (productId: string, saved: boolean) => void;
  getById: (productId: string) => DemoProductDetail | undefined;
  markOnboardingHintSeen: () => void;
  toggleNotifications: () => void;
  confirmAge: () => void;
  upgradeDemoAccount: () => void;
  resetDemoAccount: () => void;
}

const DemoCatalogContext = createContext<DemoCatalogContextValue | null>(null);

const REFERENCE_NOW_MS = Date.parse('2026-12-17T20:00:00Z');

/**
 * Seed save timestamps for the demo's preset saved items while preserving their
 * catalog order on first paint: the first saved item receives the newest stamp so
 * the descending "most recently saved first" sort keeps its original position.
 */
function createInitialSavedAt(): Record<string, number> {
  const timestamps: Record<string, number> = {};
  const presetSaved = DEMO_CATALOG.filter((dto) => dto.saved);
  presetSaved.forEach((dto, index) => {
    timestamps[dto.product_id] = presetSaved.length - index;
  });
  return timestamps;
}

function mapDetailDto(dto: DemoProductDetailDto, isSaved: boolean): DemoProductDetail {
  const card = mapFeedCardDtoToDomain(dto, DEMO_FRESHNESS_TTL_MS, REFERENCE_NOW_MS);
  const imageSource = resolveCatalogImage(dto.product_id, dto.image.url);
  const remoteGallery = dto.gallery_urls.filter((url) => url.length > 0);
  return {
    ...card,
    saved: isSaved,
    description: dto.description,
    category: dto.category,
    countryCode: dto.country_code,
    affiliateUrl: dto.affiliate_url,
    galleryUrls: remoteGallery.length > 0 ? dto.gallery_urls : [dto.image.url],
    imageSource,
    gallerySources:
      remoteGallery.length > 0
        ? dto.gallery_urls.map((url) => (url ? { uri: url } : imageSource))
        : [imageSource],
    variants: dto.variants.map((v) => ({
      id: v.id,
      label: v.label,
      availabilityStatus: v.availability_status,
    })),
    isDemo: true,
  };
}

/**
 * In-memory demo catalog + session provider (Model layer) backing all screens
 * until Supabase Auth, RLS, and *_v1 RPCs are connected.
 */
export function DemoCatalogProvider({ children }: { children: ReactNode }) {
  const [savedIds, setSavedIds] = useState<Set<string>>(
    () => new Set(DEMO_CATALOG.filter((p) => p.saved).map((p) => p.product_id)),
  );
  const [savedAt, setSavedAt] = useState<Record<string, number>>(() => createInitialSavedAt());
  const [feedCursorIndex, setFeedCursorIndex] = useState(0);
  const [savedScrollOffset, setSavedScrollOffset] = useState(0);
  const [marketCountry, setMarketCountry] = useState<MarketCountry>('FR');
  const [session, setSession] = useState<DemoSessionState>({
    isAnonymous: true,
    ageConfirmed: false,
    notificationsEnabled: false,
    onboardingHintSeen: false,
  });

  const market = useMemo(
    () =>
      SUPPORTED_MARKETS.find((m) => m.countryCode === marketCountry) ?? SUPPORTED_MARKETS[0],
    [marketCountry],
  );

  const items = useMemo(
    () => DEMO_CATALOG.map((dto) => mapDetailDto(dto, savedIds.has(dto.product_id))),
    [savedIds],
  );

  // MB 5.1 & BB 7.3: Discover Feed only displays fresh, verified 'available' offers
  const feedItems = useMemo(
    () => items.filter((item) => item.availability.status === 'available'),
    [items],
  );

  // DI 11 / MB 5.8: Saved Items show the most recently saved first.
  const savedOrder = useMemo(
    () =>
      Object.entries(savedAt)
        .sort(([, a], [, b]) => b - a)
        .map(([productId]) => productId),
    [savedAt],
  );

  const setSaved = useCallback((productId: string, saved: boolean) => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (saved) {
        next.add(productId);
      } else {
        next.delete(productId);
      }
      return next;
    });
    setSavedAt((prev) => {
      if (saved) {
        return { ...prev, [productId]: Date.now() };
      }
      if (!(productId in prev)) {
        return prev;
      }
      const next = { ...prev };
      delete next[productId];
      return next;
    });
    if (saved) {
      trackEvent('product_saved', { product_id: productId });
    }
    void haptic.save(saved);
    playSfx(saved ? 'saveOn' : 'saveOff');
  }, []);

  const toggleSave = useCallback(
    (productId: string) => {
      const currentlySaved = savedIds.has(productId);
      const nextSaved = !currentlySaved;
      setSaved(productId, nextSaved);
      return nextSaved;
    },
    [savedIds, setSaved],
  );

  const getById = useCallback(
    (productId: string) => items.find((item) => item.productId === productId),
    [items],
  );

  const markOnboardingHintSeen = useCallback(() => {
    setSession((prev) => {
      if (prev.onboardingHintSeen) return prev;
      trackEvent('onboarding_completed', { session_id: 'demo' });
      return { ...prev, onboardingHintSeen: true };
    });
  }, []);

  const toggleNotifications = useCallback(() => {
    setSession((prev) => ({
      ...prev,
      notificationsEnabled: !prev.notificationsEnabled,
    }));
  }, []);

  const confirmAge = useCallback(() => {
    setSession((prev) => ({ ...prev, ageConfirmed: true }));
  }, []);

  const upgradeDemoAccount = useCallback(() => {
    setSession((prev) => ({ ...prev, isAnonymous: false }));
  }, []);

  const resetDemoAccount = useCallback(() => {
    setSavedIds(new Set());
    setSavedAt({});
    setFeedCursorIndex(0);
    setSavedScrollOffset(0);
    setSession({
      isAnonymous: true,
      ageConfirmed: false,
      notificationsEnabled: false,
      onboardingHintSeen: false,
    });
  }, []);

  const value = useMemo<DemoCatalogContextValue>(
    () => ({
      items,
      feedItems,
      savedIds,
      savedOrder,
      feedCursorIndex,
      setFeedCursorIndex,
      savedScrollOffset,
      setSavedScrollOffset,
      market,
      session,
      setMarketCountry,
      toggleSave,
      setSaved,
      getById,
      markOnboardingHintSeen,
      toggleNotifications,
      confirmAge,
      upgradeDemoAccount,
      resetDemoAccount,
    }),
    [
      items,
      feedItems,
      savedIds,
      savedOrder,
      feedCursorIndex,
      savedScrollOffset,
      market,
      session,
      toggleSave,
      setSaved,
      getById,
      markOnboardingHintSeen,
      toggleNotifications,
      confirmAge,
      upgradeDemoAccount,
      resetDemoAccount,
    ],
  );

  return <DemoCatalogContext.Provider value={value}>{children}</DemoCatalogContext.Provider>;
}

export function useDemoCatalog(): DemoCatalogContextValue {
  const ctx = useContext(DemoCatalogContext);
  if (!ctx) {
    throw new Error('useDemoCatalog must be used inside DemoCatalogProvider');
  }
  return ctx;
}
