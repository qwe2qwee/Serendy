import { SymbolView } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvailabilityBadge } from '@/components/AvailabilityBadge';
import { ProductVisual } from '@/components/ProductVisual';
import type { ProductDetailViewModel } from '@/features/product/viewmodel/useProductDetailViewModel';
import { useIsWideWeb } from '@/lib/layout';
import { brand, opacity, radius, space, touch, type, useTheme } from '@/theme';

const HERO_MAX_HEIGHT = 420;

/** Presentational Product Detail screen pushed above the tab bar (DI 8.2–8.5, 11.2). */
export function ProductDetailView({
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
  onSelectImageIndex,
  onSelectVariant,
  onToggleSave,
  onVisitStore,
  onOpenSimilar,
}: ProductDetailViewModel) {
  const theme = useTheme();
  const wide = useIsWideWeb();
  const { width } = useWindowDimensions();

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

  const gallery = item.gallerySources;
  const activeSource = gallery[activeImageIndex] ?? item.imageSource;
  const isUnavailable = item.availability.status === 'unavailable';
  const contentWidth = wide ? Math.min(480, (width - 80) / 2) : Math.min(640, width - space.lg * 2);
  const heroHeight = Math.min(HERO_MAX_HEIGHT, Math.round(contentWidth * (5 / 4)));

  const visitButton = (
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
        {canVisitStore
          ? 'Visit store'
          : !isAvailableInMarket
            ? 'Not available in selected market'
            : 'Unavailable at store'}
      </Text>
      {canVisitStore ? (
        <SymbolView
          name={{ ios: 'arrow.up.right', android: 'arrow_outward', web: 'arrow_outward' }}
          size={18}
          tintColor={theme.onAccentFill}
        />
      ) : null}
    </Pressable>
  );

  const details = (
    <>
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
                color: item.availability.status === 'unknown' ? theme.textMuted : theme.textHeading,
              },
            ]}
          >
            {formattedPrice}
          </Text>
          <AvailabilityBadge status={item.availability.status} />
        </View>

        <Text style={[styles.caption, { color: theme.textMuted }]}>{freshnessLabel}</Text>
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
                  source={sim.imageSource}
                  title={sim.title}
                  aspectRatio={1}
                  style={styles.similarImage}
                />
                <Text numberOfLines={2} style={[styles.similarTitle, { color: theme.textHeading }]}>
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

      {wide ? (
        <View style={styles.wideCta}>
          {partnerError ? (
            <Text style={[styles.errorText, { color: theme.danger }]}>{partnerError}</Text>
          ) : null}
          {visitButton}
        </View>
      ) : null}
    </>
  );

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

      <ScrollView contentContainerStyle={[styles.scrollContent, wide ? styles.scrollWide : null]}>
        <View style={wide ? styles.split : undefined}>
          <View style={[styles.galleryBox, isUnavailable ? styles.dimmedVisual : undefined, wide ? styles.splitMedia : null]}>
            <ProductVisual
              source={activeSource}
              title={item.title}
              aspectRatio={null}
              style={{ height: heroHeight }}
            />
            {gallery.length > 1 ? (
              <View style={styles.galleryOverlay} pointerEvents="box-none">
                <View style={styles.galleryDots}>
                  {gallery.map((_, idx) => {
                    const active = idx === activeImageIndex;
                    return (
                      <Pressable
                        key={idx}
                        accessibilityRole="button"
                        accessibilityLabel={`Image ${idx + 1} of ${gallery.length}`}
                        onPress={() => onSelectImageIndex(idx)}
                        style={styles.dotBtn}
                      >
                        <View
                          style={[
                            styles.dot,
                            { backgroundColor: active ? theme.accentFill : brand.slate },
                          ]}
                        />
                      </Pressable>
                    );
                  })}
                </View>
                <View style={[styles.galleryPill, { backgroundColor: theme.overlay }]}>
                  <Text style={[styles.galleryText, { color: theme.textBody }]}>
                    {activeImageIndex + 1}/{gallery.length}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>

          <View style={wide ? styles.splitBody : styles.stackBody}>{details}</View>
        </View>
      </ScrollView>

      {wide ? null : (
        <View style={[styles.footer, { borderTopColor: theme.divider, backgroundColor: theme.bg }]}>
          {partnerError ? (
            <Text style={[styles.errorText, { color: theme.danger }]}>{partnerError}</Text>
          ) : null}
          {visitButton}
        </View>
      )}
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
  scrollWide: {
    maxWidth: 1040,
  },
  split: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.xl,
  },
  splitMedia: {
    flex: 1,
    minWidth: 0,
  },
  splitBody: {
    flex: 1,
    minWidth: 0,
    gap: space.lg,
  },
  stackBody: {
    gap: space.lg,
  },
  galleryBox: {
    position: 'relative',
  },
  dimmedVisual: {
    opacity: 0.55,
  },
  galleryOverlay: {
    position: 'absolute',
    start: space.md,
    end: space.md,
    bottom: space.md,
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
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 8,
    height: 8,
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
  wideCta: {
    gap: space.xs,
    marginTop: space.sm,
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
