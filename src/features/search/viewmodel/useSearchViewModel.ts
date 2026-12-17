import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { useDemoCatalog, type DemoProductDetail } from '@/features/catalog/model/demoCatalogStore';
import { formatMoney } from '@/lib/localization';

export interface SearchResultRow {
  item: DemoProductDetail;
  formattedPrice: string;
}

export interface SearchViewModel {
  query: string;
  categories: string[];
  selectedCategory: string | null;
  onlyAvailable: boolean;
  results: SearchResultRow[];
  onChangeQuery: (value: string) => void;
  onSelectCategory: (category: string | null) => void;
  onToggleAvailable: () => void;
  onOpenProduct: (productId: string) => void;
  onOpenVoice: () => void;
}

/** ViewModel for Search & Filters (MB 5.4). */
export function useSearchViewModel(initialQuery?: string): SearchViewModel {
  const router = useRouter();
  const { items } = useDemoCatalog();
  const [query, setQuery] = useState(initialQuery ?? '');
  const [prevInitialQuery, setPrevInitialQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [onlyAvailable, setOnlyAvailable] = useState(false);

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

  const results = useMemo<SearchResultRow[]>(() => {
    const normalized = query.trim().toLowerCase();
    return items
      .filter((item) => {
        if (selectedCategory && item.category !== selectedCategory) {
          return false;
        }
        if (onlyAvailable && item.availability.status !== 'available') {
          return false;
        }
        if (!normalized) {
          return true;
        }
        const haystack = `${item.title} ${item.brand ?? ''} ${item.category} ${item.merchant.name}`.toLowerCase();
        return haystack.includes(normalized);
      })
      .map((item) => ({
        item,
        formattedPrice: formatMoney(item.price),
      }));
  }, [items, onlyAvailable, query, selectedCategory]);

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
    selectedCategory,
    onlyAvailable,
    results,
    onChangeQuery: setQuery,
    onSelectCategory: setSelectedCategory,
    onToggleAvailable,
    onOpenProduct,
    onOpenVoice,
  };
}
