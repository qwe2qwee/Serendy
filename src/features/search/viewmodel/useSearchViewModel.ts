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

/** Results revealed per page; further pages load on scroll once the backend pages (audit #2). */
const SEARCH_PAGE_SIZE = 20;

export interface SearchViewModel {
  query: string;
  categories: string[];
  merchants: string[];
  selectedCategory: string | null;
  selectedMerchant: string | null;
  priceFilter: PriceFilterKey;
  onlyAvailable: boolean;
  hasActiveFilters: boolean;
  /** The current page of results (a prefix of all matches). */
  results: SearchResultRow[];
  /** Total matches across all pages, shown in the result counter. */
  totalCount: number;
  /** True while more matches remain beyond the current page. */
  hasMore: boolean;
  /** Reveals the next page; wired to FlashList's `onEndReached`. */
  onEndReached: () => void;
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

  // Pagination scaffold (UX audit #2): keep a page window over the full match set.
  // The demo catalog holds 6 items, so `hasMore` stays false and nothing changes
  // visually — the wiring is ready for the paged `*_v1` results later.
  const [visibleCount, setVisibleCount] = useState(SEARCH_PAGE_SIZE);
  const filterSignature = `${query}\u0000${selectedCategory ?? ''}\u0000${selectedMerchant ?? ''}\u0000${priceFilter}\u0000${onlyAvailable ? '1' : '0'}`;
  const [prevFilterSignature, setPrevFilterSignature] = useState(filterSignature);
  if (filterSignature !== prevFilterSignature) {
    // A new query/filter set starts from the first page.
    setPrevFilterSignature(filterSignature);
    setVisibleCount(SEARCH_PAGE_SIZE);
  }

  const visibleResults = useMemo(
    () => (visibleCount >= results.length ? results : results.slice(0, visibleCount)),
    [results, visibleCount],
  );

  const hasMore = visibleCount < results.length;

  const onEndReached = useCallback(() => {
    setVisibleCount((count) =>
      count < results.length ? Math.min(count + SEARCH_PAGE_SIZE, results.length) : count,
    );
  }, [results.length]);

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
    results: visibleResults,
    totalCount: results.length,
    hasMore,
    onEndReached,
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
