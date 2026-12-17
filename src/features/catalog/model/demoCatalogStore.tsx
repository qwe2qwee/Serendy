import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  DEMO_CATALOG,
  DEMO_FRESHNESS_TTL_MS,
  type DemoProductDetailDto,
} from '@/features/catalog/model/demoCatalog';
import { mapFeedCardDtoToDomain } from '@/features/discover/model/discoverMapper';
import type { AvailabilityStatus, FeedCardItem } from '@/types/product';

export interface DemoProductDetail extends FeedCardItem {
  description: string;
  category: string;
  countryCode: string;
  affiliateUrl: string;
  variants: {
    id: string;
    label: string;
    availabilityStatus: AvailabilityStatus;
  }[];
  isDemo: true;
}

interface DemoCatalogContextValue {
  items: DemoProductDetail[];
  savedIds: Set<string>;
  toggleSave: (productId: string) => boolean;
  setSaved: (productId: string, saved: boolean) => void;
  getById: (productId: string) => DemoProductDetail | undefined;
}

const DemoCatalogContext = createContext<DemoCatalogContextValue | null>(null);

const REFERENCE_NOW_MS = Date.parse('2026-12-17T20:00:00Z');

function mapDetailDto(dto: DemoProductDetailDto, isSaved: boolean): DemoProductDetail {
  const card = mapFeedCardDtoToDomain(dto, DEMO_FRESHNESS_TTL_MS, REFERENCE_NOW_MS);
  return {
    ...card,
    saved: isSaved,
    description: dto.description,
    category: dto.category,
    countryCode: dto.country_code,
    affiliateUrl: dto.affiliate_url,
    variants: dto.variants.map((v) => ({
      id: v.id,
      label: v.label,
      availabilityStatus: v.availability_status,
    })),
    isDemo: true,
  };
}

/**
 * In-memory demo catalog provider (Model layer) backing Discover, Search, Saved,
 * Assistant, and Product Detail until Supabase *_v1 RPCs are connected.
 */
export function DemoCatalogProvider({ children }: { children: ReactNode }) {
  const [savedIds, setSavedIds] = useState<Set<string>>(
    () => new Set(DEMO_CATALOG.filter((p) => p.saved).map((p) => p.product_id)),
  );

  const items = useMemo(
    () => DEMO_CATALOG.map((dto) => mapDetailDto(dto, savedIds.has(dto.product_id))),
    [savedIds],
  );

  const toggleSave = useCallback((productId: string) => {
    let nextSaved = false;
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) {
        next.delete(productId);
        nextSaved = false;
      } else {
        next.add(productId);
        nextSaved = true;
      }
      return next;
    });
    return nextSaved;
  }, []);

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
  }, []);

  const getById = useCallback(
    (productId: string) => items.find((item) => item.productId === productId),
    [items],
  );

  const value = useMemo<DemoCatalogContextValue>(
    () => ({ items, savedIds, toggleSave, setSaved, getById }),
    [items, savedIds, toggleSave, setSaved, getById],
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
