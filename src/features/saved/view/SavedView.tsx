import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { SymbolView } from 'expo-symbols';
import { memo, useCallback, useRef } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { AvailabilityBadge } from '@/components/AvailabilityBadge';
import { LoadMoreFooter } from '@/components/LoadMoreFooter';
import { ProductVisual } from '@/components/ProductVisual';
import type { SavedProductCard, SavedViewModel } from '@/features/saved/viewmodel/useSavedViewModel';
import { enterPreset, imageChrome, radius, space, touch, type, useMotion, useTheme } from '@/theme';

const GRID_COLUMNS = 2;
const GRID_GAP = space.md;
const HALF_GAP = GRID_GAP / 2;
const CONTENT_MAX_WIDTH = 640;

interface SavedCardProps {
  card: SavedProductCard;
  onOpenProduct: (productId: string) => void;
  onRemoveSaved: (productId: string, title: string) => void;
}

// Memoized cell: FlashList v2 recycles views, so cells must stay cheap to re-render.
const SavedCard = memo(function SavedCard({
  card,
  onOpenProduct,
  onRemoveSaved,
}: SavedCardProps) {
  const theme = useTheme();
  const { item, formattedPrice } = card;

  return (
    <View style={[styles.gridCard, { backgroundColor: theme.surface1 }]}>
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={`${item.title}, ${formattedPrice}, ${item.merchant.name}. Open details`}
        onPress={() => onOpenProduct(item.productId)}
        recycleKey={item.productId}
        style={styles.cardLink}
      >
        <ProductVisual
          source={item.imageSource}
          title={item.title}
          aspectRatio={4 / 5}
          style={styles.visual}
        />

        <View style={styles.cardBody}>
          <Text numberOfLines={1} style={[styles.merchant, { color: theme.textMuted }]}>
            {item.merchant.name}
          </Text>
          <Text numberOfLines={2} style={[styles.title, { color: theme.textHeading }]}>
            {item.title}
          </Text>
          <Text style={[styles.price, { color: theme.textHeading }]}>{formattedPrice}</Text>
          <View style={styles.badgeRow}>
            <AvailabilityBadge status={item.availability.status} />
          </View>
        </View>
      </AnimatedPressable>

      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={`Remove ${item.title} from saved`}
        accessibilityState={{ selected: true }}
        onPress={() => onRemoveSaved(item.productId, item.title)}
        recycleKey={item.productId}
        style={[styles.heartPill, { backgroundColor: imageChrome.saveFill }]}
      >
        <SymbolView
          name={{ ios: 'heart.fill', android: 'favorite', web: 'favorite' }}
          size={18}
          tintColor={theme.accentOnImage}
        />
      </AnimatedPressable>
    </View>
  );
});

const SavedEmptyState = memo(function SavedEmptyState({
  onGoToDiscover,
}: {
  onGoToDiscover: () => void;
}) {
  const theme = useTheme();
  const { reduced } = useMotion();

  return (
    <Animated.View
      entering={enterPreset(reduced)}
      style={[styles.emptyCard, { backgroundColor: theme.surface1 }]}
    >
      <SymbolView
        name={{ ios: 'heart', android: 'favorite_border', web: 'favorite_border' }}
        size={36}
        tintColor={theme.textMuted}
      />
      <Text style={[styles.emptyTitle, { color: theme.textHeading }]}>No saved items yet</Text>
      <Text style={[styles.emptyBody, { color: theme.textMuted }]}>
        Save products while exploring Discover to compare prices and stock later.
      </Text>
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel="Explore Discover"
        onPress={onGoToDiscover}
        style={[styles.primaryButton, { backgroundColor: theme.accentFill }]}
        pressedStyle={{ backgroundColor: theme.accentFillPressed }}
      >
        <Text style={[styles.primaryButtonText, { color: theme.onAccentFill }]}>
          Explore Discover
        </Text>
      </AnimatedPressable>
    </Animated.View>
  );
});

const keyExtractor = (card: SavedProductCard) => card.item.productId;

/** Presentational Saved Items grid with undo snackbar (DI 6.8 & 11). */
export function SavedView({
  availableCards,
  unavailableCards,
  savedCount,
  hasMore,
  onEndReached,
  initialScrollOffset,
  onScrollOffsetChange,
  undoCandidateTitle,
  onRemoveSaved,
  onUndoRemove,
  onOpenProduct,
  onGoToDiscover,
}: SavedViewModel) {
  const theme = useTheme();
  const listRef = useRef<FlashListRef<SavedProductCard>>(null);
  const hasRestoredRef = useRef(false);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      onScrollOffsetChange(event.nativeEvent.contentOffset.y);
    },
    [onScrollOffsetChange],
  );

  // MB 5.2: restore the saved grid position once, after the list has laid out.
  const handleLoad = useCallback(() => {
    if (hasRestoredRef.current || initialScrollOffset <= 0) {
      return;
    }
    hasRestoredRef.current = true;
    listRef.current?.scrollToOffset({ offset: initialScrollOffset, animated: false });
  }, [initialScrollOffset]);

  const renderItem = useCallback(
    ({ item }: { item: SavedProductCard }) => (
      <View style={styles.cell}>
        <SavedCard card={item} onOpenProduct={onOpenProduct} onRemoveSaved={onRemoveSaved} />
      </View>
    ),
    [onOpenProduct, onRemoveSaved],
  );

  // MB 5.8: sold-out cards live in a labelled bottom section, not the live grid.
  const unavailableSection =
    unavailableCards.length > 0 ? (
      <View style={styles.footerSection}>
        <Text
          accessibilityRole="header"
          style={[styles.sectionHeading, { color: theme.textMuted }]}
        >
          Unavailable
        </Text>
        <View style={styles.footerGrid}>
          {unavailableCards.map((card) => (
            <View key={card.item.productId} style={styles.footerCell}>
              <SavedCard card={card} onOpenProduct={onOpenProduct} onRemoveSaved={onRemoveSaved} />
            </View>
          ))}
        </View>
      </View>
    ) : null;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.root, { backgroundColor: theme.bg }]}>
      <FlashList
        ref={listRef}
        data={availableCards}
        numColumns={GRID_COLUMNS}
        // DI 11: two-column grid. Masonry keeps each card at its natural height;
        // optimizeItemArrangement is off so the recent-first save order is preserved.
        masonry
        optimizeItemArrangement={false}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        onLoad={handleLoad}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <Text style={[styles.heading, { color: theme.textHeading }]}>
            Saved
            {savedCount > 0 ? (
              <Text style={{ color: theme.textMuted }}> · {savedCount}</Text>
            ) : null}
          </Text>
        }
        ListEmptyComponent={
          savedCount === 0 ? <SavedEmptyState onGoToDiscover={onGoToDiscover} /> : null
        }
        ListFooterComponent={
          unavailableSection || hasMore ? (
            <>
              {unavailableSection}
              {hasMore ? <LoadMoreFooter /> : null}
            </>
          ) : null
        }
        onEndReached={onEndReached}
        onEndReachedThreshold={0.5}
      />

      {undoCandidateTitle ? (
        <View style={[styles.snackbar, { backgroundColor: theme.surface3 }]}>
          <Text numberOfLines={1} style={[styles.snackbarText, { color: theme.textBody }]}>
            Removed {undoCandidateTitle}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Undo remove"
            onPress={onUndoRemove}
            style={styles.undoButton}
          >
            <Text style={[styles.undoText, { color: theme.accentText }]}>Undo</Text>
          </Pressable>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  list: {
    flex: 1,
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: 'center',
  },
  // Padding-only (FlashList restricts contentContainerStyle); per-cell padding builds the gaps.
  listContent: {
    paddingHorizontal: space.lg - HALF_GAP,
    paddingTop: space.md,
    paddingBottom: space.xxl,
  },
  heading: {
    ...type.display,
    paddingHorizontal: HALF_GAP,
    marginBottom: HALF_GAP,
  },
  cell: {
    padding: HALF_GAP,
  },
  // Bottom "Unavailable" section (MB 5.8). Fixed 50% cells keep the same two-column
  // rhythm as the grid; padding (not gap) builds the spacing so widths stay exact.
  footerSection: {
    marginTop: space.md,
  },
  sectionHeading: {
    ...type.headline,
    paddingHorizontal: HALF_GAP,
    marginBottom: HALF_GAP,
  },
  footerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  footerCell: {
    width: '50%',
    padding: HALF_GAP,
  },
  emptyCard: {
    marginHorizontal: HALF_GAP,
    borderRadius: radius.card,
    padding: space.xl,
    alignItems: 'center',
    gap: space.md,
  },
  emptyTitle: {
    ...type.title,
  },
  emptyBody: {
    ...type.body,
    textAlign: 'center',
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: radius.button,
    paddingHorizontal: space.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    ...type.label,
  },
  gridCard: {
    position: 'relative',
    borderRadius: radius.card,
    overflow: 'hidden',
  },
  cardLink: {
    width: '100%',
  },
  visual: {
    borderRadius: 0,
  },
  heartPill: {
    position: 'absolute',
    top: space.sm,
    end: space.sm,
    width: touch.min,
    height: touch.min,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  cardBody: {
    padding: space.md,
    gap: space.xs,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  merchant: {
    ...type.caption,
  },
  title: {
    ...type.headline,
    fontSize: 15,
    lineHeight: 20,
  },
  price: {
    ...type.price,
    fontSize: 17,
    lineHeight: 22,
  },
  snackbar: {
    marginHorizontal: space.lg,
    marginBottom: space.md,
    borderRadius: radius.button,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  snackbarText: {
    ...type.body,
    flex: 1,
  },
  undoButton: {
    minHeight: touch.min,
    justifyContent: 'center',
    paddingHorizontal: space.sm,
  },
  undoText: {
    ...type.label,
  },
});
