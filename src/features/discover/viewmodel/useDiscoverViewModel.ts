import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useDemoCatalog, type DemoProductDetail } from '@/features/catalog/model/demoCatalogStore';
import { createOutboundClickId, trackEvent } from '@/lib/analytics';
import { formatMoney } from '@/lib/localization';
import { openPartnerUrl } from '@/lib/partnerLinking';
import { playSfx } from '@/lib/sfx';
import { haptic } from '@/theme';

export type DiscoverFeedUiState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      currentItem: DemoProductDetail;
      formattedPrice: string;
      position: number;
      totalCount: number;
      showSwipeHint: boolean;
    }
  | { status: 'empty'; message: string };

export interface DiscoverViewModel {
  uiState: DiscoverFeedUiState;
  canGoPrevious: boolean;
  partnerError: string | null;
  onNextCard: () => void;
  onPreviousCard: () => void;
  onResetFeed: () => void;
  onRetryFeed: () => void;
  onToggleSave: () => void;
  onOpenDetail: () => void;
  onVisitStore: () => void;
  onOpenSearch: () => void;
  onOpenVoice: () => void;
  onOpenSettings: () => void;
}

const DEMO_FEED_SESSION_ID = `feed-${Date.now().toString(36)}`;

/**
 * ViewModel for Discover Feed (P0, MB 5.1–5.2).
 * Filters strictly to fresh, available offers (`feedItems`), emits analytics,
 * and manages loading / ready / empty / error states.
 */
export function useDiscoverViewModel(): DiscoverViewModel {
  const router = useRouter();
  const {
    feedItems,
    market,
    session,
    toggleSave,
    markOnboardingHintSeen,
    feedCursorIndex: cursorIndex,
    setFeedCursorIndex: setCursorIndex,
  } = useDemoCatalog();
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [partnerError, setPartnerError] = useState<string | null>(null);
  const lastImpressionId = useRef<string | null>(null);

  const currentItem = cursorIndex < feedItems.length ? feedItems[cursorIndex] : undefined;

  useEffect(() => {
    if (!currentItem || isLoading || errorMsg) {
      return;
    }
    if (lastImpressionId.current !== currentItem.productId) {
      lastImpressionId.current = currentItem.productId;
      trackEvent('feed_impression', {
        product_id: currentItem.productId,
        position: cursorIndex + 1,
        feed_session_id: DEMO_FEED_SESSION_ID,
      });
    }
  }, [currentItem, cursorIndex, errorMsg, isLoading]);

  // Warm the next product photo so it is decoded before the card animates in (MB 9.1).
  useEffect(() => {
    const source = feedItems[cursorIndex + 1]?.imageSource;
    if (source && typeof source === 'object' && !Array.isArray(source)) {
      const uri = (source as { uri?: string }).uri;
      if (typeof uri === 'string' && uri.length > 0) {
        void Image.prefetch(uri);
      }
    }
  }, [cursorIndex, feedItems]);

  const uiState = useMemo<DiscoverFeedUiState>(() => {
    if (isLoading) {
      return { status: 'loading' };
    }
    if (errorMsg) {
      return { status: 'error', message: errorMsg };
    }
    if (!currentItem) {
      return {
        status: 'empty',
        message: 'You have seen all verified demo items. Restart the feed or explore Search.',
      };
    }

    return {
      status: 'ready',
      currentItem,
      formattedPrice: formatMoney(currentItem.price, market.locale),
      position: cursorIndex + 1,
      totalCount: feedItems.length,
      showSwipeHint: !session.onboardingHintSeen && cursorIndex === 0,
    };
  }, [
    currentItem,
    cursorIndex,
    errorMsg,
    feedItems.length,
    isLoading,
    market.locale,
    session.onboardingHintSeen,
  ]);

  const onNextCard = useCallback(() => {
    if (currentItem) {
      trackEvent('product_passed', { product_id: currentItem.productId });
    }
    markOnboardingHintSeen();
    setPartnerError(null);
    setCursorIndex((prev) => Math.min(prev + 1, feedItems.length));
  }, [currentItem, feedItems.length, markOnboardingHintSeen, setCursorIndex]);

  const canGoPrevious = cursorIndex > 0;

  const onPreviousCard = useCallback(() => {
    setPartnerError(null);
    setCursorIndex((prev) => Math.max(0, prev - 1));
  }, [setCursorIndex]);

  const onResetFeed = useCallback(() => {
    setPartnerError(null);
    setErrorMsg(null);
    setCursorIndex(0);
  }, [setCursorIndex]);

  const onRetryFeed = useCallback(() => {
    setErrorMsg(null);
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
    }, 280);
  }, []);

  const onToggleSave = useCallback(() => {
    if (!currentItem) {
      return;
    }
    markOnboardingHintSeen();
    toggleSave(currentItem.productId);
  }, [currentItem, markOnboardingHintSeen, toggleSave]);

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
    setPartnerError(null);
    trackEvent('merchant_outbound_clicked', {
      offer_id: currentItem.offerId,
      click_id: createOutboundClickId(),
    });
    void openPartnerUrl(currentItem.affiliateUrl).then((ok) => {
      if (!ok) {
        setPartnerError('Could not open partner store link.');
        void haptic.error();
        playSfx('error');
      }
    });
  }, [currentItem]);

  const onOpenSearch = useCallback(() => {
    router.push('/search');
  }, [router]);

  const onOpenVoice = useCallback(() => {
    router.push('/voice');
  }, [router]);

  const onOpenSettings = useCallback(() => {
    router.push('/settings');
  }, [router]);

  return {
    uiState,
    canGoPrevious,
    partnerError,
    onNextCard,
    onPreviousCard,
    onResetFeed,
    onRetryFeed,
    onToggleSave,
    onOpenDetail,
    onVisitStore,
    onOpenSearch,
    onOpenVoice,
    onOpenSettings,
  };
}
