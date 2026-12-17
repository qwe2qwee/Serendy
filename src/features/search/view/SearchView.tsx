import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvailabilityBadge } from '@/components/AvailabilityBadge';
import { ProductVisual } from '@/components/ProductVisual';
import {
  PRICE_FILTER_OPTIONS,
  type SearchViewModel,
} from '@/features/search/viewmodel/useSearchViewModel';
import { KeyboardAwareScrollView } from '@/lib/keyboard';
import { opacity, radius, space, touch, type, useTheme } from '@/theme';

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

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.root, { backgroundColor: theme.bg }]}>
      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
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

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: filtersOpen }}
            accessibilityLabel="Filters"
            onPress={() => setFiltersOpen((open) => !open)}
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

        {filtersOpen ? (
          <View style={[styles.filterPanel, { backgroundColor: theme.surface1 }]}>
            <Text style={[styles.filterLabel, { color: theme.textMuted }]}>Availability</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: onlyAvailable }}
              onPress={onToggleAvailable}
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

            <Text style={[styles.filterLabel, { color: theme.textMuted }]}>Price</Text>
            <View style={styles.chipRow}>
              {PRICE_FILTER_OPTIONS.map((opt) => {
                const active = priceFilter === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => onSelectPriceFilter(opt.key)}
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
            <View style={styles.chipRow}>
              {merchants.map((merchant) => {
                const active = selectedMerchant === merchant;
                return (
                  <Pressable
                    key={merchant}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => onSelectMerchant(active ? null : merchant)}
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
          </View>
        ) : null}

        {results.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.surface1 }]}>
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
          </View>
        ) : (
          <View style={styles.list}>
            {results.map(({ item, formattedPrice }) => (
              <Pressable
                key={item.productId}
                accessibilityRole="button"
                accessibilityLabel={`${item.title}, ${formattedPrice}`}
                onPress={() => onOpenProduct(item.productId)}
                style={({ pressed }) => [
                  styles.rowCard,
                  {
                    backgroundColor: theme.surface1,
                    transform: [{ scale: pressed ? opacity.pressedScale : 1 }],
                  },
                ]}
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
                            item.availability.status === 'unknown'
                              ? theme.textMuted
                              : theme.textHeading,
                        },
                      ]}
                    >
                      {formattedPrice}
                    </Text>
                    <AvailabilityBadge status={item.availability.status} />
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.xxl,
    gap: space.md,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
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
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: touch.gap,
  },
  filtersChip: {
    flexDirection: 'row',
    gap: space.xs,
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
  list: {
    gap: space.lg,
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
