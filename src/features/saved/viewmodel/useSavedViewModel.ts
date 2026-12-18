import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { useDemoCatalog, type DemoProductDetail } from '@/features/catalog/model/demoCatalogStore';
import { formatMoney } from '@/lib/localization';

export interface SavedProductCard {
  item: DemoProductDetail;
  formattedPrice: string;
}

export interface SavedViewModel {
  cards: SavedProductCard[];
  savedCount: number;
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
  const { items, market, savedOrder, setSaved } = useDemoCatalog();
  const [undoTarget, setUndoTarget] = useState<{ id: string; title: string } | null>(null);

  useEffect(() => {
    if (!undoTarget) {
      return;
    }
    const timer = setTimeout(() => {
      setUndoTarget(null);
    }, SNACKBAR_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [undoTarget]);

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
    cards,
    savedCount: cards.length,
    undoCandidateTitle: undoTarget?.title ?? null,
    onRemoveSaved,
    onUndoRemove,
    onOpenProduct,
    onGoToDiscover,
  };
}
