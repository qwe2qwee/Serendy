import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { useDemoCatalog, type DemoProductDetail } from '@/features/catalog/model/demoCatalogStore';
import { formatMoney } from '@/lib/localization';
import { openPartnerUrl } from '@/lib/partnerLinking';

export interface ProductDetailViewModel {
  item: DemoProductDetail | null;
  formattedPrice: string;
  selectedVariantId: string | null;
  similarItems: { item: DemoProductDetail; formattedPrice: string }[];
  onBack: () => void;
  onSelectVariant: (variantId: string) => void;
  onToggleSave: () => void;
  onVisitStore: () => void;
  onOpenSimilar: (productId: string) => void;
}

/** ViewModel for Product Detail pushed on the Root Stack (MB 5.3, DI 11.2). */
export function useProductDetailViewModel(productId?: string): ProductDetailViewModel {
  const router = useRouter();
  const { items, getById, toggleSave } = useDemoCatalog();
  const item = productId ? (getById(productId) ?? null) : null;
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    item?.variants[0]?.id ?? null,
  );

  const formattedPrice = useMemo(
    () => (item ? formatMoney(item.price) : ''),
    [item],
  );

  const similarItems = useMemo(() => {
    if (!item) {
      return [];
    }
    return items
      .filter((candidate) => candidate.productId !== item.productId)
      .slice(0, 3)
      .map((candidate) => ({
        item: candidate,
        formattedPrice: formatMoney(candidate.price),
      }));
  }, [item, items]);

  const onBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }, [router]);

  const onToggleSave = useCallback(() => {
    if (!item) {
      return;
    }
    toggleSave(item.productId);
  }, [item, toggleSave]);

  const onVisitStore = useCallback(() => {
    if (!item) {
      return;
    }
    void openPartnerUrl(item.affiliateUrl);
  }, [item]);

  const onOpenSimilar = useCallback(
    (similarId: string) => {
      router.push({ pathname: '/product/[id]', params: { id: similarId } });
    },
    [router],
  );

  return {
    item,
    formattedPrice,
    selectedVariantId,
    similarItems,
    onBack,
    onSelectVariant: setSelectedVariantId,
    onToggleSave,
    onVisitStore,
    onOpenSimilar,
  };
}
