import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useDemoCatalog, type DemoProductDetail } from '@/features/catalog/model/demoCatalogStore';
import { formatMoney } from '@/lib/localization';

export interface SavedProductCard {
  item: DemoProductDetail;
  formattedPrice: string;
}

export interface SavedViewModel {
  /** Live cards (available + price-unknown) shown in the main grid. */
  availableCards: SavedProductCard[];
  /** Sold-out cards grouped into the bottom "Unavailable" section (MB 5.8). */
  unavailableCards: SavedProductCard[];
  savedCount: number;
  /** Persisted grid scroll offset, restored on mount so returning keeps the position (MB 5.2). */
  initialScrollOffset: number;
  onScrollOffsetChange: (offset: number) => void;
  undoCandidateTitle: string | null;
  onRemoveSaved: (productId: string, title: string) => void;
  onUndoRemove: () => void;
  onOpenProduct: (productId: string) => void;
  onGoToDiscover: () => void;
}

const SNACKBAR_TIMEOUT_MS = 4000;

/** ViewModel for Saved Items (MB 5.8, DI 6.8) with auto-dismiss undo snackbar. */
export function useSavedViewModel(): SavedViewModel {
  const router = useRouter();
  const { items, market, savedOrder, setSaved, savedScrollOffset, setSavedScrollOffset } =
    useDemoCatalog();
  const [undoTarget, setUndoTarget] = useState<{ id: string; title: string } | null>(null);
  const scrollOffsetRef = useRef(savedScrollOffset);

  useEffect(() => {
    if (!undoTarget) {
      return;
    }
    const timer = setTimeout(() => {
      setUndoTarget(null);
    }, SNACKBAR_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [undoTarget]);

  const onScrollOffsetChange = useCallback((offset: number) => {
    scrollOffsetRef.current = offset;
  }, []);

  // MB 5.2: commit the grid position when the screen blurs (e.g. opening a product)
  // so returning to Saved resumes the same spot instead of resetting to the top.
  useFocusEffect(
    useCallback(() => {
      return () => {
        setSavedScrollOffset(scrollOffsetRef.current);
      };
    }, [setSavedScrollOffset]),
  );

  // MB 5.8 / DI 11: most recently saved first, driven by the store's save order.
  const cards = useMemo<SavedProductCard[]>(() => {
    const byId = new Map(items.map((item) => [item.productId, item]));
    return savedOrder.flatMap((productId) => {
      const item = byId.get(productId);
      if (!item?.saved) {
        return [];
      }
      return [{ item, formattedPrice: formatMoney(item.price, market.locale) }];
    });
  }, [items, savedOrder, market.locale]);

  // MB 5.8: sold-out items sink into a labelled section so live/compare-able
  // cards stay on top. Price-unknown stays in the main grid (it is not sold out).
  const { availableCards, unavailableCards } = useMemo(() => {
    const available: SavedProductCard[] = [];
    const unavailable: SavedProductCard[] = [];
    for (const card of cards) {
      (card.item.availability.status === 'unavailable' ? unavailable : available).push(card);
    }
    return { availableCards: available, unavailableCards: unavailable };
  }, [cards]);

  const onRemoveSaved = useCallback(
    (productId: string, title: string) => {
      setSaved(productId, false);
      setUndoTarget({ id: productId, title });
    },
    [setSaved],
  );

  const onUndoRemove = useCallback(() => {
    if (!undoTarget) {
      return;
    }
    setSaved(undoTarget.id, true);
    setUndoTarget(null);
  }, [setSaved, undoTarget]);

  const onOpenProduct = useCallback(
    (productId: string) => {
      router.push({ pathname: '/product/[id]', params: { id: productId } });
    },
    [router],
  );

  const onGoToDiscover = useCallback(() => {
    router.replace('/');
  }, [router]);

  return {
    availableCards,
    unavailableCards,
    savedCount: cards.length,
    initialScrollOffset: savedScrollOffset,
    onScrollOffsetChange,
    undoCandidateTitle: undoTarget?.title ?? null,
    onRemoveSaved,
    onUndoRemove,
    onOpenProduct,
    onGoToDiscover,
  };
}
