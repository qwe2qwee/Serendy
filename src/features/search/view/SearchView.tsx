import { FlashList } from '@shopify/flash-list';
import { SymbolView } from 'expo-symbols';
import { memo, useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnimatedPressable } from '@/components/AnimatedPressable';
import { AvailabilityBadge } from '@/components/AvailabilityBadge';
import { LoadMoreFooter } from '@/components/LoadMoreFooter';
import { ProductVisual } from '@/components/ProductVisual';
import {
  PRICE_FILTER_OPTIONS,
  type PriceFilterKey,
  type SearchResultRow,
  type SearchViewModel,
} from '@/features/search/viewmodel/useSearchViewModel';
import { enterPreset, exitPreset, radius, space, touch, type, useMotion, useTheme } from '@/theme';

const CONTENT_MAX_WIDTH = 640;

/** DI 6.3: the chip is 36 tall with its touch target expanded to 44. */
const CHIP_HIT_SLOP = { top: 4, bottom: 4 } as const;

interface SearchResultCardProps {
  row: SearchResultRow;
  onOpenProduct: (productId: string) => void;
}

// Memoized cell: FlashList v2 recycles views, so cells must stay cheap to re-render.
const SearchResultCard = memo(function SearchResultCard({
  row,
  onOpenProduct,
}: SearchResultCardProps) {
  const theme = useTheme();
  const { item, formattedPrice } = row;

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${formattedPrice}`}
      onPress={() => onOpenProduct(item.productId)}
      recycleKey={item.productId}
      style={[styles.rowCard, { backgroundColor: theme.surface1 }]}
    >
      <ProductVisual
        source={item.imageSource}
        title={item.title}
        aspectRatio={1}
        style={styles.thumb}
      />
      <View style={styles.rowBody}>
        <Text numberOfLines={1} style={[styles.rowMeta, { color: theme.textMuted }]}>
          {item.brand ? `${item.brand} · ${item.merchant.name}` : item.merchant.name}
        </Text>
        <Text numberOfLines={2} style={[styles.rowTitle, { color: theme.textHeading }]}>
          {item.title}
        </Text>
        <View style={styles.rowFooter}>
          <Text
            style={[
              styles.rowPrice,
              {
                color:
                  item.availability.status === 'unknown' ? theme.textMuted : theme.textHeading,
              },
            ]}
          >
            {formattedPrice}
          </Text>
          <AvailabilityBadge status={item.availability.status} />
        </View>
      </View>
    </AnimatedPressable>
  );
});

const SearchEmptyState = memo(function SearchEmptyState({
  onClearFilters,
}: {
  onClearFilters: () => void;
}) {
  const theme = useTheme();
  const { reduced } = useMotion();

  return (
    <Animated.View
      entering={enterPreset(reduced)}
      style={[styles.emptyCard, { backgroundColor: theme.surface1 }]}
    >
      <SymbolView
        name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
        size={32}
        tintColor={theme.textMuted}
      />
      <Text style={[styles.emptyTitle, { color: theme.textHeading }]}>No matches found</Text>
      <Text style={[styles.emptySubtitle, { color: theme.textMuted }]}>
        Try clearing a filter or searching another category or price range.
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Clear filters"
        onPress={onClearFilters}
        style={[styles.clearBtn, { backgroundColor: theme.accentFill }]}
      >
        <Text style={[styles.chipText, { color: theme.onAccentFill }]}>Clear filters</Text>
      </Pressable>
    </Animated.View>
  );
});

/**
 * Removable chip for an applied advanced filter. Uses `surface2` + `borderStrong`
 * (never `accentFill`) so the screen keeps a single Lime signal (DI 6.2).
 */
const ActiveFilterChip = memo(function ActiveFilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Remove ${label} filter`}
      onPress={onRemove}
      hitSlop={CHIP_HIT_SLOP}
      style={[
        styles.chip,
        styles.activeChip,
        { backgroundColor: theme.surface2, borderColor: theme.borderStrong },
      ]}
    >
      <Text style={[styles.chipText, { color: theme.textBody }]}>{label}</Text>
      <SymbolView
        name={{ ios: 'xmark', android: 'close', web: 'close' }}
        size={14}
        tintColor={theme.textBody}
      />
    </Pressable>
  );
});

interface SearchListHeaderProps {
  filtersOpen: boolean;
  onlyAvailable: boolean;
  priceFilter: PriceFilterKey;
  selectedMerchant: string | null;
  merchants: string[];
  resultCount: number;
  onToggleAvailable: () => void;
  onSelectPriceFilter: (key: PriceFilterKey) => void;
  onSelectMerchant: (merchant: string | null) => void;
}

/**
 * The filter panel + result counter scroll with the results (kept memoized so the
 * search field, which stays pinned above, never remounts). The TextInput must stay
 * out of FlashList's header or it would drop focus on every data change.
 */
const SearchListHeader = memo(function SearchListHeader({
  filtersOpen,
  onlyAvailable,
  priceFilter,
  selectedMerchant,
  merchants,
  resultCount,
  onToggleAvailable,
  onSelectPriceFilter,
  onSelectMerchant,
}: SearchListHeaderProps) {
  const theme = useTheme();
  const { reduced } = useMotion();

  return (
    <View style={styles.listHeader}>
      {filtersOpen ? (
        <Animated.View
          entering={enterPreset(reduced)}
          exiting={exitPreset(reduced)}
          style={[styles.filterPanel, { backgroundColor: theme.surface1 }]}
        >
          <Text style={[styles.filterLabel, { color: theme.textMuted }]}>Availability</Text>
          <View style={styles.chipWrap}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: onlyAvailable }}
              onPress={onToggleAvailable}
              hitSlop={CHIP_HIT_SLOP}
              style={[
                styles.chip,
                { backgroundColor: onlyAvailable ? theme.accentFill : theme.surface2 },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: onlyAvailable ? theme.onAccentFill : theme.textBody },
                ]}
              >
                {onlyAvailable ? '✓ In stock' : 'In stock'}
              </Text>
            </Pressable>
          </View>

          <Text style={[styles.filterLabel, { color: theme.textMuted }]}>Price</Text>
          <View style={styles.chipWrap}>
            {PRICE_FILTER_OPTIONS.map((opt) => {
              const active = priceFilter === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => onSelectPriceFilter(opt.key)}
                  hitSlop={CHIP_HIT_SLOP}
                  style={[
                    styles.chip,
                    { backgroundColor: active ? theme.accentFill : theme.surface2 },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? theme.onAccentFill : theme.textBody },
                    ]}
                  >
                    {active ? `✓ ${opt.label}` : opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.filterLabel, { color: theme.textMuted }]}>Store</Text>
          <View style={styles.chipWrap}>
            {merchants.map((merchant) => {
              const active = selectedMerchant === merchant;
              return (
                <Pressable
                  key={merchant}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => onSelectMerchant(active ? null : merchant)}
                  hitSlop={CHIP_HIT_SLOP}
                  style={[
                    styles.chip,
                    { backgroundColor: active ? theme.accentFill : theme.surface2 },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? theme.onAccentFill : theme.textBody },
                    ]}
                  >
                    {active ? `✓ ${merchant}` : merchant}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>
      ) : null}

      {resultCount > 0 ? (
        <Text style={[styles.resultsCount, { color: theme.textMuted }]}>
          {resultCount === 1 ? '1 result' : `${resultCount} results`}
        </Text>
      ) : null}
    </View>
  );
});

const RowSeparator = () => <View style={styles.rowSeparator} />;

const keyExtractor = (row: SearchResultRow) => row.item.productId;

/** Presentational Search & Filter screen (MB 5.4, DI 6.5). */
export function SearchView({
  query,
  categories,
  merchants,
  selectedCategory,
  selectedMerchant,
  priceFilter,
  onlyAvailable,
  hasActiveFilters,
  results,
  totalCount,
  hasMore,
  onEndReached,
  onChangeQuery,
  onSelectCategory,
  onSelectMerchant,
  onSelectPriceFilter,
  onToggleAvailable,
  onClearFilters,
  onSubmitSearch,
  onOpenProduct,
  onOpenVoice,
}: SearchViewModel) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const advancedFilterCount =
    (onlyAvailable ? 1 : 0) + (priceFilter !== 'all' ? 1 : 0) + (selectedMerchant ? 1 : 0);
  const priceFilterLabel = PRICE_FILTER_OPTIONS.find((opt) => opt.key === priceFilter)?.label;

  const renderItem = useCallback(
    ({ item }: { item: SearchResultRow }) => (
      <SearchResultCard row={item} onOpenProduct={onOpenProduct} />
    ),
    [onOpenProduct],
  );

  // The search field stays pinned above the list (FlashList would remount a header
  // TextInput on every data change and drop focus); the filter panel and results
  // scroll with the list so results keep their space when the panel or keyboard opens.
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.root, { backgroundColor: theme.bg }]}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={[styles.heading, { color: theme.textHeading }]}>Search</Text>
          {hasActiveFilters ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear all filters"
              onPress={onClearFilters}
              style={styles.clearLink}
            >
              <Text style={[styles.clearLinkText, { color: theme.accentText }]}>Clear</Text>
            </Pressable>
          ) : null}
        </View>

        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: theme.surface2,
              borderColor: focused ? theme.borderStrong : 'transparent',
            },
          ]}
        >
          <SymbolView
            name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
            size={18}
            tintColor={theme.textMuted}
          />
          <TextInput
            value={query}
            onChangeText={onChangeQuery}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onSubmitEditing={onSubmitSearch}
            placeholder="Try: bag under 80, merino, kettle..."
            placeholderTextColor={theme.textMuted}
            returnKeyType="search"
            style={[styles.input, { color: theme.textBody }]}
            accessibilityLabel="Search products"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Start voice search"
            onPress={onOpenVoice}
            style={({ pressed }) => [styles.micButton, { opacity: pressed ? 0.7 : 1 }]}
          >
            <SymbolView
              name={{ ios: 'mic', android: 'mic', web: 'mic' }}
              size={20}
              tintColor={theme.accentText}
            />
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipStrip}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: filtersOpen }}
            accessibilityLabel="Filters"
            onPress={() => setFiltersOpen((open) => !open)}
            hitSlop={CHIP_HIT_SLOP}
            style={[
              styles.chip,
              styles.filtersChip,
              { backgroundColor: advancedFilterCount > 0 ? theme.accentFill : theme.surface2 },
            ]}
          >
            <SymbolView
              name={{ ios: 'slider.horizontal.3', android: 'tune', web: 'tune' }}
              size={16}
              tintColor={advancedFilterCount > 0 ? theme.onAccentFill : theme.textBody}
            />
            <Text
              style={[
                styles.chipText,
                { color: advancedFilterCount > 0 ? theme.onAccentFill : theme.textBody },
              ]}
            >
              {advancedFilterCount > 0 ? `Filters ${advancedFilterCount}` : 'Filters'}
            </Text>
          </Pressable>

          {categories.map((category) => {
            const active = selectedCategory === category;
            return (
              <Pressable
                key={category}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => onSelectCategory(active ? null : category)}
                hitSlop={CHIP_HIT_SLOP}
                style={[
                  styles.chip,
                  { backgroundColor: active ? theme.accentFill : theme.surface2 },
                ]}
              >
                <Text
                  style={[styles.chipText, { color: active ? theme.onAccentFill : theme.textBody }]}
                >
                  {active ? `✓ ${category}` : category}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {advancedFilterCount > 0 ? (
          <View style={styles.chipWrap}>
            {onlyAvailable ? (
              <ActiveFilterChip label="In stock" onRemove={onToggleAvailable} />
            ) : null}
            {priceFilter !== 'all' && priceFilterLabel ? (
              <ActiveFilterChip
                label={priceFilterLabel}
                onRemove={() => onSelectPriceFilter('all')}
              />
            ) : null}
            {selectedMerchant ? (
              <ActiveFilterChip
                label={selectedMerchant}
                onRemove={() => onSelectMerchant(null)}
              />
            ) : null}
          </View>
        ) : null}
      </View>

      <FlashList
        data={results}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={RowSeparator}
        ListHeaderComponent={
          <SearchListHeader
            filtersOpen={filtersOpen}
            onlyAvailable={onlyAvailable}
            priceFilter={priceFilter}
            selectedMerchant={selectedMerchant}
            merchants={merchants}
            resultCount={totalCount}
            onToggleAvailable={onToggleAvailable}
            onSelectPriceFilter={onSelectPriceFilter}
            onSelectMerchant={onSelectMerchant}
          />
        }
        ListEmptyComponent={<SearchEmptyState onClearFilters={onClearFilters} />}
        ListFooterComponent={hasMore ? <LoadMoreFooter /> : null}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.5}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.md,
    gap: space.md,
  },
  list: {
    flex: 1,
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: 'center',
  },
  listContent: {
    paddingHorizontal: space.lg,
    paddingBottom: space.xxl,
  },
  listHeader: {
    gap: space.sm,
    paddingBottom: space.md,
  },
  rowSeparator: {
    height: space.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heading: {
    ...type.display,
  },
  clearLink: {
    minHeight: touch.min,
    justifyContent: 'center',
    paddingHorizontal: space.sm,
  },
  clearLinkText: {
    ...type.label,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.input,
    borderWidth: 1.5,
    paddingStart: space.md,
    paddingEnd: space.xs,
    minHeight: touch.min,
    gap: space.sm,
  },
  input: {
    flex: 1,
    ...type.body,
    paddingVertical: space.sm,
  },
  micButton: {
    width: touch.min,
    height: touch.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /** Horizontal, scrollable category strip (used as a ScrollView contentContainer). */
  chipStrip: {
    flexDirection: 'row',
    gap: touch.gap,
    paddingEnd: space.lg,
  },
  /** Wrapping rows inside the filter panel and the active-filter row. */
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: touch.gap,
  },
  filtersChip: {
    flexDirection: 'row',
    gap: space.xs,
  },
  activeChip: {
    flexDirection: 'row',
    gap: space.xs,
    borderWidth: 1,
  },
  filterPanel: {
    borderRadius: radius.card,
    padding: space.lg,
    gap: space.sm,
  },
  filterLabel: {
    ...type.caption,
    marginTop: space.xs,
  },
  chip: {
    minHeight: 36,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    ...type.label,
  },
  emptyCard: {
    borderRadius: radius.card,
    padding: space.xl,
    alignItems: 'center',
    gap: space.md,
    marginTop: space.md,
  },
  emptyTitle: {
    ...type.title,
  },
  emptySubtitle: {
    ...type.body,
    textAlign: 'center',
  },
  clearBtn: {
    minHeight: touch.min,
    paddingHorizontal: space.xl,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultsCount: {
    ...type.caption,
  },
  rowCard: {
    flexDirection: 'row',
    borderRadius: radius.card,
    padding: space.lg,
    gap: space.md,
    alignItems: 'center',
  },
  thumb: {
    width: 96,
    borderRadius: radius.button,
  },
  rowBody: {
    flex: 1,
    gap: space.xs,
  },
  rowMeta: {
    ...type.caption,
  },
  rowTitle: {
    ...type.headline,
  },
  rowFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    marginTop: space.xs,
  },
  rowPrice: {
    ...type.price,
    fontSize: 17,
    lineHeight: 22,
  },
});
