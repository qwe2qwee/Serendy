import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { useDemoCatalog, type DemoProductDetail } from '@/features/catalog/model/demoCatalogStore';
import { formatMoney } from '@/lib/localization';
import { openPartnerUrl } from '@/lib/partnerLinking';

export type DiscoverFeedUiState =
  | { status: 'loading' }
  | {
      status: 'ready';
      currentItem: DemoProductDetail;
      formattedPrice: string;
      position: number;
      totalCount: number;
    }
  | { status: 'empty'; message: string };

export interface DiscoverViewModel {
  uiState: DiscoverFeedUiState;
  onNextCard: () => void;
  onResetFeed: () => void;
  onToggleSave: () => void;
  onOpenDetail: () => void;
  onVisitStore: () => void;
  onOpenVoice: () => void;
  onOpenSettings: () => void;
}

/**
 * ViewModel for Discover Feed (P0).
 * Manages card cursor, save toggle, and navigation commands over the demo catalog.
 */
export function useDiscoverViewModel(): DiscoverViewModel {
  const router = useRouter();
  const { items, toggleSave } = useDemoCatalog();
  const [cursorIndex, setCursorIndex] = useState(0);

  const currentItem = cursorIndex < items.length ? items[cursorIndex] : undefined;

  const uiState = useMemo<DiscoverFeedUiState>(() => {
    if (!currentItem) {
      return {
        status: 'empty',
        message: 'You have seen all demo items for now. Restart the feed or explore Search.',
      };
    }

    return {
      status: 'ready',
      currentItem,
      formattedPrice: formatMoney(currentItem.price),
      position: cursorIndex + 1,
      totalCount: items.length,
    };
  }, [currentItem, cursorIndex, items.length]);

  const onNextCard = useCallback(() => {
    setCursorIndex((prev) => Math.min(prev + 1, items.length));
  }, [items.length]);

  const onResetFeed = useCallback(() => {
    setCursorIndex(0);
  }, []);

  const onToggleSave = useCallback(() => {
    if (!currentItem) {
      return;
    }
    toggleSave(currentItem.productId);
  }, [currentItem, toggleSave]);

  const onOpenDetail = useCallback(() => {
    if (!currentItem) {
      return;
    }
    router.push({
      pathname: '/product/[id]',
      params: { id: currentItem.productId },
    });
  }, [currentItem, router]);

  const onVisitStore = useCallback(() => {
    if (!currentItem) {
      return;
    }
    void openPartnerUrl(currentItem.affiliateUrl);
  }, [currentItem]);

  const onOpenVoice = useCallback(() => {
    router.push('/voice');
  }, [router]);

  const onOpenSettings = useCallback(() => {
    router.push('/settings');
  }, [router]);

  return {
    uiState,
    onNextCard,
    onResetFeed,
    onToggleSave,
    onOpenDetail,
    onVisitStore,
    onOpenVoice,
    onOpenSettings,
  };
}
