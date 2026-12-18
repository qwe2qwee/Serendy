import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { useDemoCatalog, type DemoProductDetail } from '@/features/catalog/model/demoCatalogStore';
import { createOutboundClickId, trackEvent } from '@/lib/analytics';
import { formatMoney, formatOfferFreshness } from '@/lib/localization';
import { openPartnerUrl } from '@/lib/partnerLinking';
import { playSfx } from '@/lib/sfx';
import { haptic } from '@/theme';

export interface ProductDetailViewModel {
  item: DemoProductDetail | null;
  formattedPrice: string;
  freshnessLabel: string;
  activeImageIndex: number;
  selectedVariantId: string | null;
  isAvailableInMarket: boolean;
  canVisitStore: boolean;
  marketNotice: string | null;
  partnerError: string | null;
  similarItems: { item: DemoProductDetail; formattedPrice: string }[];
  onBack: () => void;
  onSelectImageIndex: (index: number) => void;
  onSelectVariant: (variantId: string) => void;
  onToggleSave: () => void;
  onVisitStore: () => void;
  onOpenSimilar: (productId: string) => void;
}

/** ViewModel for Product Detail pushed on the Root Stack (MB 5.3, 5.10, DI 8.2–8.5, 11.2). */
export function useProductDetailViewModel(productId?: string): ProductDetailViewModel {
  const router = useRouter();
  const { items, market, getById, toggleSave } = useDemoCatalog();
  const item = productId ? (getById(productId) ?? null) : null;

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    item?.variants[0]?.id ?? null,
  );
  const [prevProductId, setPrevProductId] = useState(item?.productId ?? null);
  const [partnerError, setPartnerError] = useState<string | null>(null);

  if ((item?.productId ?? null) !== prevProductId) {
    setPrevProductId(item?.productId ?? null);
    setActiveImageIndex(0);
    setSelectedVariantId(item?.variants[0]?.id ?? null);
    setPartnerError(null);
  }

  useEffect(() => {
    if (item) {
      trackEvent('product_view', { product_id: item.productId });
    }
  }, [item]);

  const formattedPrice = useMemo(
    () => (item ? formatMoney(item.price, market.locale) : ''),
    [item, market.locale],
  );

  const freshnessLabel = useMemo(
    () =>
      item
        ? formatOfferFreshness(
            item.availability.status,
            item.availability.checkedAt,
            item.countryCode,
          )
        : '',
    [item],
  );

  const selectedVariant = useMemo(
    () => item?.variants.find((v) => v.id === selectedVariantId) ?? null,
    [item, selectedVariantId],
  );

  const isAvailableInMarket = Boolean(item && item.countryCode === market.countryCode);

  const marketNotice = useMemo(() => {
    if (!item) return null;
    if (!isAvailableInMarket) {
      return `Offer listed for ${item.countryCode} (${item.price.currency}) · Not available in your selected market (${market.countryCode}).`;
    }
    if (item.availability.status === 'unavailable') {
      return 'Currently unavailable at partner store. Check similar items below.';
    }
    if (selectedVariant && selectedVariant.availabilityStatus === 'unavailable') {
      return `Option ${selectedVariant.label} is currently unavailable.`;
    }
    return null;
  }, [isAvailableInMarket, item, market.countryCode, selectedVariant]);

  const canVisitStore = Boolean(
    item &&
      isAvailableInMarket &&
      item.availability.status !== 'unavailable' &&
      (!selectedVariant || selectedVariant.availabilityStatus !== 'unavailable'),
  );

  const similarItems = useMemo(() => {
    if (!item) {
      return [];
    }
    return items
      .filter(
        (candidate) =>
          candidate.productId !== item.productId &&
          candidate.availability.status === 'available',
      )
      .slice(0, 3)
      .map((candidate) => ({
        item: candidate,
        formattedPrice: formatMoney(candidate.price, market.locale),
      }));
  }, [item, items, market.locale]);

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

  const onSelectVariant = useCallback(
    (variantId: string) => {
      if (selectedVariantId === variantId) {
        return;
      }
      void haptic.select();
      setSelectedVariantId(variantId);
    },
    [selectedVariantId],
  );

  const onVisitStore = useCallback(() => {
    if (!item) {
      return;
    }
    setPartnerError(null);
    trackEvent('merchant_outbound_clicked', {
      offer_id: item.offerId,
      click_id: createOutboundClickId(),
    });
    void openPartnerUrl(item.affiliateUrl).then((ok) => {
      if (!ok) {
        setPartnerError('Could not open the partner store link.');
        void haptic.error();
        playSfx('error');
      }
    });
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
    freshnessLabel,
    activeImageIndex,
    selectedVariantId,
    isAvailableInMarket,
    canVisitStore,
    marketNotice,
    partnerError,
    similarItems,
    onBack,
    onSelectImageIndex: setActiveImageIndex,
    onSelectVariant,
    onToggleSave,
    onVisitStore,
    onOpenSimilar,
  };
}
