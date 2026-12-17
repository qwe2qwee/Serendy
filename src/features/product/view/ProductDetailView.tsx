import { SymbolView } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvailabilityBadge } from '@/components/AvailabilityBadge';
import { ProductVisual } from '@/components/ProductVisual';
import type { ProductDetailViewModel } from '@/features/product/viewmodel/useProductDetailViewModel';
import { opacity, radius, space, touch, type, useTheme } from '@/theme';

/** Presentational Product Detail screen pushed above the tab bar (DI 8.2–8.5, 11.2). */
export function ProductDetailView({
  item,
  formattedPrice,
  activeImageIndex,
  selectedVariantId,
  canVisitStore,
  marketNotice,
  partnerError,
  similarItems,
  onBack,
  onSelectImageIndex,
  onSelectVariant,
  onToggleSave,
  onVisitStore,
  onOpenSimilar,
}: ProductDetailViewModel) {
  const theme = useTheme();

  if (!item) {
    return (
      <SafeAreaView style={[styles.root, styles.centered, { backgroundColor: theme.bg }]}>
        <Text style={[styles.title, { color: theme.textHeading }]}>Product unavailable</Text>
        <Pressable
          accessibilityRole="button"
          onPress={onBack}
          style={[styles.primaryButton, { backgroundColor: theme.accentFill }]}
        >
          <Text style={[styles.primaryText, { color: theme.onAccentFill }]}>Go back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const gallery = item.galleryUrls;
  const activeUrl = gallery[activeImageIndex] ?? item.image.url;
  const isUnavailable = item.availability.status === 'unavailable';

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.bg }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={onBack}
          style={({ pressed }) => [
            styles.headerBtn,
            { backgroundColor: theme.surface2, opacity: pressed ? 0.75 : 1 },
          ]}
        >
          <SymbolView
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            size={20}
            tintColor={theme.textBody}
          />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={item.saved ? 'Remove from saved' : 'Save product'}
          accessibilityState={{ selected: item.saved }}
          onPress={onToggleSave}
          style={({ pressed }) => [
            styles.headerBtn,
            { backgroundColor: theme.surface2, opacity: pressed ? 0.75 : 1 },
          ]}
        >
          <SymbolView
            name={
              item.saved
                ? { ios: 'heart.fill', android: 'favorite', web: 'favorite' }
                : { ios: 'heart', android: 'favorite_border', web: 'favorite_border' }
            }
            size={20}
            tintColor={item.saved ? theme.accentText : theme.textBody}
          />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.galleryBox}>
          <View style={isUnavailable ? styles.dimmedVisual : undefined}>
            <ProductVisual
              url={activeUrl}
              title={`${item.title} (${activeImageIndex + 1}/${gallery.length})`}
              isDemo={item.isDemo}
            />
          </View>

          {gallery.length > 1 ? (
            <View style={styles.galleryControls}>
              <View style={[styles.galleryPill, { backgroundColor: theme.overlay }]}>
                <Text style={[styles.galleryText, { color: theme.textBody }]}>
                  {activeImageIndex + 1}/{gallery.length}
                </Text>
              </View>
              <View style={styles.galleryDots}>
                {gallery.map((_, idx) => {
                  const active = idx === activeImageIndex;
                  return (
                    <Pressable
                      key={idx}
                      accessibilityRole="button"
                      accessibilityLabel={`Image ${idx + 1} of ${gallery.length}`}
                      onPress={() => onSelectImageIndex(idx)}
                      style={[
                        styles.dotBtn,
                        {
                          backgroundColor: active ? theme.accentFill : theme.surface3,
                        },
                      ]}
                    />
                  );
                })}
              </View>
            </View>
          ) : null}
        </View>

        <View style={styles.metaBlock}>
          <Text style={[styles.brand, { color: theme.textMuted }]}>
            {item.brand ? `${item.brand} · ${item.merchant.name}` : item.merchant.name}
          </Text>
          <Text style={[styles.title, { color: theme.textHeading }]}>{item.title}</Text>

          <View style={styles.priceRow}>
            <Text
              style={[
                styles.price,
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

          {item.availability.checkedAt ? (
            <Text style={[styles.caption, { color: theme.textMuted }]}>
              Market {item.countryCode} · Last checked {item.availability.checkedAt}
            </Text>
          ) : null}
        </View>

        {marketNotice ? (
          <View style={[styles.noticeCard, { backgroundColor: theme.surface1 }]}>
            <SymbolView
              name={{ ios: 'nosign', android: 'block', web: 'block' }}
              size={16}
              tintColor={theme.textMuted}
            />
            <Text style={[styles.noticeText, { color: theme.textBody }]}>{marketNotice}</Text>
          </View>
        ) : null}

        {item.variants.length > 0 ? (
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>Options</Text>
            <View style={styles.variantRow}>
              {item.variants.map((variant) => {
                const selected = selectedVariantId === variant.id;
                const variantUnavailable = variant.availabilityStatus === 'unavailable';
                return (
                  <Pressable
                    key={variant.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => onSelectVariant(variant.id)}
                    style={[
                      styles.variantChip,
                      {
                        backgroundColor: selected ? theme.accentFill : theme.surface2,
                        opacity: variantUnavailable && !selected ? opacity.disabled : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.variantText,
                        { color: selected ? theme.onAccentFill : theme.textBody },
                      ]}
                    >
                      {variantUnavailable ? `${variant.label} (Out)` : variant.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        <Text style={[styles.description, { color: theme.textBody }]}>{item.description}</Text>

        {similarItems.length > 0 ? (
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>Similar items</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.similarRow}
            >
              {similarItems.map(({ item: sim, formattedPrice: simPrice }) => (
                <Pressable
                  key={sim.productId}
                  accessibilityRole="button"
                  onPress={() => onOpenSimilar(sim.productId)}
                  style={[styles.similarCard, { backgroundColor: theme.surface1 }]}
                >
                  <ProductVisual
                    url={sim.image.url}
                    title={sim.title}
                    aspectRatio={1}
                    style={styles.similarImage}
                    isDemo={sim.isDemo}
                  />
                  <Text numberOfLines={1} style={[styles.similarTitle, { color: theme.textHeading }]}>
                    {sim.title}
                  </Text>
                  <Text style={[styles.similarPrice, { color: theme.textBody }]}>{simPrice}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}

        <Text style={[styles.caption, { color: theme.textMuted }]}>
          Purchase is completed on the partner website. Links may include affiliate tracking.
        </Text>
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: theme.divider, backgroundColor: theme.bg }]}>
        {partnerError ? (
          <Text style={[styles.errorText, { color: theme.danger }]}>{partnerError}</Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !canVisitStore }}
          accessibilityLabel={`Visit ${item.merchant.name}`}
          disabled={!canVisitStore}
          onPress={onVisitStore}
          style={({ pressed }) => [
            styles.primaryButton,
            {
              backgroundColor: !canVisitStore
                ? theme.surface2
                : pressed
                  ? theme.accentFillPressed
                  : theme.accentFill,
              opacity: !canVisitStore ? opacity.disabled : 1,
              transform: [{ scale: pressed && canVisitStore ? opacity.pressedScale : 1 }],
            },
          ]}
        >
          <Text
            style={[
              styles.primaryText,
              { color: !canVisitStore ? theme.textMuted : theme.onAccentFill },
            ]}
          >
            {canVisitStore ? 'Visit store' : 'Unavailable at store'}
          </Text>
          {canVisitStore ? (
            <SymbolView
              name={{ ios: 'arrow.up.right', android: 'arrow_outward', web: 'arrow_outward' }}
              size={18}
              tintColor={theme.onAccentFill}
            />
          ) : null}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
    gap: space.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  headerBtn: {
    width: touch.min,
    height: touch.min,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: space.lg,
    paddingBottom: space.xxl,
    gap: space.lg,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  galleryBox: {
    position: 'relative',
    gap: space.sm,
  },
  dimmedVisual: {
    opacity: 0.55,
  },
  galleryControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  galleryPill: {
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
  },
  galleryText: {
    ...type.caption,
    fontWeight: '600',
  },
  galleryDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  dotBtn: {
    width: 10,
    height: 10,
    borderRadius: radius.pill,
  },
  metaBlock: {
    gap: space.xs,
  },
  brand: {
    ...type.caption,
  },
  title: {
    ...type.title,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space.xs,
  },
  price: {
    ...type.price,
  },
  caption: {
    ...type.caption,
  },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderRadius: radius.input,
    padding: space.md,
  },
  noticeText: {
    ...type.caption,
    flex: 1,
  },
  section: {
    gap: space.sm,
  },
  sectionLabel: {
    ...type.label,
  },
  variantRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: touch.gap,
  },
  variantChip: {
    minHeight: 40,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  variantText: {
    ...type.label,
  },
  description: {
    ...type.body,
  },
  similarRow: {
    gap: space.sm,
  },
  similarCard: {
    width: 140,
    borderRadius: radius.button,
    padding: space.sm,
    gap: space.xs,
  },
  similarImage: {
    borderRadius: radius.input,
  },
  similarTitle: {
    ...type.label,
  },
  similarPrice: {
    ...type.price,
    fontSize: 15,
    lineHeight: 20,
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    gap: space.xs,
  },
  errorText: {
    ...type.caption,
    textAlign: 'center',
  },
  primaryButton: {
    minHeight: 54,
    borderRadius: radius.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
  },
  primaryText: {
    ...type.label,
  },
});
