import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { parsePromptToFilters } from '@/features/assistant/model/assistantParser';
import { useDemoCatalog, type DemoProductDetail } from '@/features/catalog/model/demoCatalogStore';
import { trackEvent } from '@/lib/analytics';
import { formatMoney } from '@/lib/localization';

export interface SearchResultRow {
  item: DemoProductDetail;
  formattedPrice: string;
}

export type PriceFilterKey = 'all' | 'under_80' | 'under_120';

export const PRICE_FILTER_OPTIONS: { key: PriceFilterKey; label: string; max?: number }[] = [
  { key: 'all', label: 'Any price' },
  { key: 'under_80', label: 'Under 80', max: 80 },
  { key: 'under_120', label: 'Under 120', max: 120 },
];

export interface SearchViewModel {
  query: string;
  categories: string[];
  merchants: string[];
  selectedCategory: string | null;
  selectedMerchant: string | null;
  priceFilter: PriceFilterKey;
  onlyAvailable: boolean;
  hasActiveFilters: boolean;
  results: SearchResultRow[];
  onChangeQuery: (value: string) => void;
  onSelectCategory: (category: string | null) => void;
  onSelectMerchant: (merchant: string | null) => void;
  onSelectPriceFilter: (key: PriceFilterKey) => void;
  onToggleAvailable: () => void;
  onClearFilters: () => void;
  onSubmitSearch: () => void;
  onOpenProduct: (productId: string) => void;
  onOpenVoice: () => void;
}

/** ViewModel for Search & Filters (MB 5.4). */
export function useSearchViewModel(initialQuery?: string): SearchViewModel {
  const router = useRouter();
  const { items, market } = useDemoCatalog();
  const [query, setQuery] = useState(initialQuery ?? '');
  const [prevInitialQuery, setPrevInitialQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedMerchant, setSelectedMerchant] = useState<string | null>(null);
  const [priceFilter, setPriceFilter] = useState<PriceFilterKey>('all');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const trackedInitial = useRef<string | undefined>(undefined);

  if (initialQuery !== prevInitialQuery) {
    setPrevInitialQuery(initialQuery);
    if (initialQuery !== undefined) {
      setQuery(initialQuery);
    }
  }

  const categories = useMemo(
    () => Array.from(new Set(items.map((item) => item.category))),
    [items],
  );

  const merchants = useMemo(
    () => Array.from(new Set(items.map((item) => item.merchant.name))),
    [items],
  );

  const results = useMemo<SearchResultRow[]>(() => {
    const trimmed = query.trim();
    const nlFilters = trimmed ? parsePromptToFilters(trimmed) : null;
    const chipMaxPrice = PRICE_FILTER_OPTIONS.find((opt) => opt.key === priceFilter)?.max;
    const effectiveMaxPrice =
      chipMaxPrice !== undefined && nlFilters?.maxPrice !== undefined
        ? Math.min(chipMaxPrice, nlFilters.maxPrice)
        : (chipMaxPrice ?? nlFilters?.maxPrice);

    const normalized = trimmed.toLowerCase();

    return items
      .filter((item) => {
        if (selectedCategory && item.category !== selectedCategory) return false;
        if (selectedMerchant && item.merchant.name !== selectedMerchant) return false;
        if (onlyAvailable && item.availability.status !== 'available') return false;
        if (effectiveMaxPrice !== undefined && Number(item.price.amount) > effectiveMaxPrice) {
          return false;
        }
        if (!normalized) return true;

        const haystack =
          `${item.title} ${item.brand ?? ''} ${item.category} ${item.merchant.name}`.toLowerCase();
        if (haystack.includes(normalized)) return true;
        if (nlFilters?.category && item.category === nlFilters.category) return true;
        return Boolean(
          nlFilters?.queryTerms.length &&
            nlFilters.queryTerms.some((term) => haystack.includes(term)),
        );
      })
      .map((item) => ({
        item,
        formattedPrice: formatMoney(item.price, market.locale),
      }));
  }, [items, market.locale, onlyAvailable, priceFilter, query, selectedCategory, selectedMerchant]);

  const activeFiltersCount =
    (selectedCategory ? 1 : 0) +
    (selectedMerchant ? 1 : 0) +
    (priceFilter !== 'all' ? 1 : 0) +
    (onlyAvailable ? 1 : 0);

  const hasActiveFilters = activeFiltersCount > 0 || query.trim().length > 0;

  const emitSearchEvent = useCallback(
    (qLen: number, fCount: number, rCount: number) => {
      trackEvent('search_submitted', {
        query_length: qLen,
        filters_count: fCount,
        results_count: rCount,
      });
    },
    [],
  );

  useEffect(() => {
    if (initialQuery && trackedInitial.current !== initialQuery) {
      trackedInitial.current = initialQuery;
      emitSearchEvent(initialQuery.trim().length, activeFiltersCount, results.length);
    }
  }, [activeFiltersCount, emitSearchEvent, initialQuery, results.length]);

  const onSubmitSearch = useCallback(() => {
    emitSearchEvent(query.trim().length, activeFiltersCount, results.length);
  }, [activeFiltersCount, emitSearchEvent, query, results.length]);

  const onClearFilters = useCallback(() => {
    setQuery('');
    setSelectedCategory(null);
    setSelectedMerchant(null);
    setPriceFilter('all');
    setOnlyAvailable(false);
  }, []);

  const onOpenProduct = useCallback(
    (productId: string) => {
      router.push({ pathname: '/product/[id]', params: { id: productId } });
    },
    [router],
  );

  const onOpenVoice = useCallback(() => {
    router.push('/voice');
  }, [router]);

  const onToggleAvailable = useCallback(() => {
    setOnlyAvailable((prev) => !prev);
  }, []);

  return {
    query,
    categories,
    merchants,
    selectedCategory,
    selectedMerchant,
    priceFilter,
    onlyAvailable,
    hasActiveFilters,
    results,
    onChangeQuery: setQuery,
    onSelectCategory: setSelectedCategory,
    onSelectMerchant: setSelectedMerchant,
    onSelectPriceFilter: setPriceFilter,
    onToggleAvailable,
    onClearFilters,
    onSubmitSearch,
    onOpenProduct,
    onOpenVoice,
  };
}
