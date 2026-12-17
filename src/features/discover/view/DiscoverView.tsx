import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import splashLogo from '@/assets/images/splash-icon.png';
import { AvailabilityBadge } from '@/components/AvailabilityBadge';
import { ProductVisual } from '@/components/ProductVisual';
import type { DiscoverViewModel } from '@/features/discover/viewmodel/useDiscoverViewModel';
import { useIsWideWeb } from '@/lib/layout';
import { brand, imageChrome, opacity, radius, scrim, space, touch, type, useTheme } from '@/theme';

const SWIPE_UP_THRESHOLD = -90;
const SWIPE_DOWN_THRESHOLD = 90;
const CARD_MAX_WIDTH = 440;

/**
 * Pure presentational Discover Feed View (MB 5.1, DI 3.7, 6.1, 7.2, 11.1).
 * Vertical swipe-up/down stays available beside Next/Previous. Save sits on the photo.
 */
export function DiscoverView({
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
  onOpenSettings,
}: DiscoverViewModel) {
  const theme = useTheme();
  const isWideWeb = useIsWideWeb();
  const translateY = useSharedValue(0);
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduceMotion(enabled);
      })
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  const panGesture = Gesture.Pan()
    .activeOffsetY([-12, 12])
    .onUpdate((event) => {
      if (event.translationY < 0) {
        translateY.value = event.translationY * 0.65;
      } else if (event.translationY > 0) {
        translateY.value = event.translationY * (canGoPrevious ? 0.65 : 0.18);
      }
    })
    .onEnd((event) => {
      if (event.translationY < SWIPE_UP_THRESHOLD || event.velocityY < -800) {
        translateY.value = 0;
        runOnJS(onNextCard)();
      } else if (
        canGoPrevious &&
        (event.translationY > SWIPE_DOWN_THRESHOLD || event.velocityY > 800)
      ) {
        translateY.value = 0;
        runOnJS(onPreviousCard)();
      } else {
        translateY.value = reduceMotion ? 0 : withSpring(0);
      }
    });

  const animatedCardStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const showHint = uiState.status === 'ready' && uiState.showSwipeHint;
  const reservedBelowCard = 72 + (showHint ? 28 : 0) + (partnerError ? 24 : 0);
  const availableHeight = Math.max(0, stage.height - reservedBelowCard);
  const cardWidth =
    stage.width > 0
      ? Math.min(CARD_MAX_WIDTH, stage.width, availableHeight > 0 ? availableHeight * (4 / 5) : CARD_MAX_WIDTH)
      : undefined;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.root, { backgroundColor: theme.bg }]}>
      {isWideWeb ? null : (
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <View style={[styles.logoDotBox, { backgroundColor: brand.black }]}>
              <Image source={splashLogo} style={styles.logoDot} contentFit="contain" />
            </View>
            <Text style={[styles.brandName, { color: theme.textHeading }]}>Serendy</Text>
          </View>

          <View style={styles.topActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Search products"
              onPress={onOpenSearch}
              style={({ pressed }) => [
                styles.iconButton,
                {
                  backgroundColor: theme.surface2,
                  transform: [{ scale: pressed ? opacity.pressedScale : 1 }],
                },
              ]}
            >
              <SymbolView
                name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
                size={20}
                tintColor={theme.textBody}
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Settings"
              onPress={onOpenSettings}
              style={({ pressed }) => [
                styles.iconButton,
                {
                  backgroundColor: theme.surface2,
                  transform: [{ scale: pressed ? opacity.pressedScale : 1 }],
                },
              ]}
            >
              <SymbolView
                name={{ ios: 'gearshape', android: 'settings', web: 'settings' }}
                size={20}
                tintColor={theme.textBody}
              />
            </Pressable>
          </View>
        </View>
      )}

      <View
        style={styles.stage}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          setStage((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
        }}
      >
        {uiState.status === 'loading' ? (
          <View
            style={[
              styles.skeletonCard,
              { backgroundColor: theme.surface2 },
              cardWidth ? { width: cardWidth } : null,
            ]}
          >
            <View style={[styles.skeletonBar, { backgroundColor: theme.surface3 }]} />
          </View>
        ) : null}

        {uiState.status === 'error' ? (
          <View style={[styles.stateCard, { backgroundColor: theme.surface1 }]}>
            <SymbolView
              name={{ ios: 'exclamationmark.triangle', android: 'error_outline', web: 'error_outline' }}
              size={36}
              tintColor={theme.danger}
            />
            <Text style={[styles.stateTitle, { color: theme.danger }]}>Network error</Text>
            <Text style={[styles.stateBody, { color: theme.textBody }]}>{uiState.message}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry loading feed"
              onPress={onRetryFeed}
              style={({ pressed }) => [
                styles.primaryButton,
                {
                  backgroundColor: pressed ? theme.accentFillPressed : theme.accentFill,
                  transform: [{ scale: pressed ? opacity.pressedScale : 1 }],
                },
              ]}
            >
              <Text style={[styles.primaryButtonText, { color: theme.onAccentFill }]}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {uiState.status === 'empty' ? (
          <View style={[styles.stateCard, { backgroundColor: theme.surface1 }]}>
            <SymbolView
              name={{ ios: 'safari', android: 'explore', web: 'explore' }}
              size={36}
              tintColor={theme.textMuted}
            />
            <Text style={[styles.stateTitle, { color: theme.textHeading }]}>No more items</Text>
            <Text style={[styles.stateBody, { color: theme.textBody }]}>{uiState.message}</Text>
            <View style={styles.emptyActions}>
              {canGoPrevious ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Previous product"
                  onPress={onPreviousCard}
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    {
                      backgroundColor: pressed ? theme.surface3 : theme.surface2,
                      transform: [{ scale: pressed ? opacity.pressedScale : 1 }],
                    },
                  ]}
                >
                  <SymbolView
                    name={{ ios: 'backward.fill', android: 'skip_previous', web: 'skip_previous' }}
                    size={18}
                    tintColor={theme.textBody}
                  />
                  <Text style={[styles.secondaryButtonText, { color: theme.textBody }]}>
                    Previous
                  </Text>
                </Pressable>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Restart demo feed"
                onPress={onResetFeed}
                style={({ pressed }) => [
                  styles.primaryButton,
                  {
                    backgroundColor: pressed ? theme.accentFillPressed : theme.accentFill,
                    transform: [{ scale: pressed ? opacity.pressedScale : 1 }],
                  },
                ]}
              >
                <Text style={[styles.primaryButtonText, { color: theme.onAccentFill }]}>
                  Restart feed
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {uiState.status === 'ready' ? (
          <View style={[styles.feedContent, cardWidth ? { width: cardWidth } : null]}>
            <GestureDetector gesture={panGesture}>
              <Animated.View style={[styles.cardShell, animatedCardStyle]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${uiState.currentItem.title}${uiState.currentItem.brand ? `, by ${uiState.currentItem.brand}` : ''}, ${uiState.formattedPrice}, ${uiState.currentItem.merchant.name}. Open details`}
                  onPress={onOpenDetail}
                  style={[styles.card, { backgroundColor: theme.surface1 }]}
                >
                  <ProductVisual
                    source={uiState.currentItem.imageSource}
                    title={uiState.currentItem.title}
                  />

                  <LinearGradient
                    colors={scrim.stops}
                    locations={scrim.locations}
                    style={styles.cardOverlay}
                  >
                    <Text numberOfLines={1} style={[styles.merchantText, { color: brand.slate }]}>
                      {uiState.currentItem.brand
                        ? `${uiState.currentItem.brand} · ${uiState.currentItem.merchant.name}`
                        : uiState.currentItem.merchant.name}
                    </Text>

                    <Text
                      numberOfLines={2}
                      maxFontSizeMultiplier={1.3}
                      style={[styles.productTitle, { color: brand.white }]}
                    >
                      {uiState.currentItem.title}
                    </Text>

                    <View style={styles.priceRow}>
                      <Text
                        maxFontSizeMultiplier={1.3}
                        style={[styles.priceText, { color: brand.white }]}
                      >
                        {uiState.formattedPrice}
                      </Text>
                      <AvailabilityBadge status={uiState.currentItem.availability.status} onImage />
                    </View>
                  </LinearGradient>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    uiState.currentItem.saved ? 'Remove from saved' : 'Save product'
                  }
                  accessibilityState={{ selected: uiState.currentItem.saved }}
                  onPress={onToggleSave}
                  style={({ pressed }) => [
                    styles.saveButton,
                    {
                      backgroundColor: imageChrome.saveFill,
                      transform: [{ scale: pressed ? opacity.pressedScale : 1 }],
                    },
                  ]}
                >
                  <SymbolView
                    name={
                      uiState.currentItem.saved
                        ? { ios: 'heart.fill', android: 'favorite', web: 'favorite' }
                        : { ios: 'heart', android: 'favorite_border', web: 'favorite_border' }
                    }
                    size={22}
                    tintColor={uiState.currentItem.saved ? theme.accentOnImage : brand.white}
                  />
                </Pressable>
              </Animated.View>
            </GestureDetector>

            {showHint ? (
              <Text style={[styles.hintText, { color: theme.textMuted }]}>
                {isWideWeb
                  ? 'Tap card for details · Use Previous or Next below'
                  : 'Swipe up for next · Swipe down for previous'}
              </Text>
            ) : null}

            {partnerError ? (
              <Text style={[styles.errorNotice, { color: theme.danger }]}>{partnerError}</Text>
            ) : null}

            <View style={styles.actionBar}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Previous product"
                accessibilityState={{ disabled: !canGoPrevious }}
                disabled={!canGoPrevious}
                onPress={onPreviousCard}
                style={({ pressed }) => [
                  styles.iconActionButton,
                  {
                    backgroundColor: pressed && canGoPrevious ? theme.surface3 : theme.surface2,
                    opacity: canGoPrevious ? 1 : opacity.disabled,
                    transform: [{ scale: pressed && canGoPrevious ? opacity.pressedScale : 1 }],
                  },
                ]}
              >
                <SymbolView
                  name={{ ios: 'backward.fill', android: 'skip_previous', web: 'skip_previous' }}
                  size={18}
                  tintColor={canGoPrevious ? theme.textBody : theme.textMuted}
                />
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Next product"
                onPress={onNextCard}
                style={({ pressed }) => [
                  styles.secondaryButton,
                  {
                    backgroundColor: pressed ? theme.surface3 : theme.surface2,
                    transform: [{ scale: pressed ? opacity.pressedScale : 1 }],
                  },
                ]}
              >
                <SymbolView
                  name={{ ios: 'forward.fill', android: 'skip_next', web: 'skip_next' }}
                  size={18}
                  tintColor={theme.textBody}
                />
                <Text style={[styles.secondaryButtonText, { color: theme.textBody }]}>Next</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Visit ${uiState.currentItem.merchant.name} store`}
                onPress={onVisitStore}
                style={({ pressed }) => [
                  styles.primaryButton,
                  styles.visitButton,
                  {
                    backgroundColor: pressed ? theme.accentFillPressed : theme.accentFill,
                    transform: [{ scale: pressed ? opacity.pressedScale : 1 }],
                  },
                ]}
              >
                <Text style={[styles.primaryButtonText, { color: theme.onAccentFill }]}>
                  Visit store
                </Text>
                <SymbolView
                  name={{ ios: 'arrow.up.right', android: 'arrow_outward', web: 'arrow_outward' }}
                  size={16}
                  tintColor={theme.onAccentFill}
                />
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  logoDotBox: {
    width: 34,
    height: 34,
    borderRadius: radius.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoDot: {
    width: 30,
    height: 30,
  },
  brandName: {
    ...type.title,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: touch.gap,
  },
  iconButton: {
    width: touch.min,
    height: touch.min,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    paddingBottom: space.md,
  },
  skeletonCard: {
    width: '100%',
    maxWidth: CARD_MAX_WIDTH,
    aspectRatio: 4 / 5,
    borderRadius: radius.card,
    justifyContent: 'flex-end',
    padding: space.lg,
  },
  skeletonBar: {
    height: 56,
    borderRadius: radius.button,
  },
  feedContent: {
    width: '100%',
    maxWidth: CARD_MAX_WIDTH,
    gap: space.md,
  },
  cardShell: {
    width: '100%',
  },
  card: {
    borderRadius: radius.card,
    overflow: 'hidden',
    position: 'relative',
  },
  cardOverlay: {
    position: 'absolute',
    bottom: 0,
    start: 0,
    end: 0,
    minHeight: '45%',
    justifyContent: 'flex-end',
    padding: space.lg,
    gap: space.xs,
  },
  merchantText: {
    ...type.caption,
  },
  productTitle: {
    ...type.headline,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    marginTop: space.xs,
  },
  priceText: {
    ...type.price,
  },
  saveButton: {
    position: 'absolute',
    top: space.md,
    end: space.md,
    width: touch.min,
    height: touch.min,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  hintText: {
    ...type.caption,
    textAlign: 'center',
  },
  errorNotice: {
    ...type.caption,
    textAlign: 'center',
  },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: touch.gap,
  },
  iconActionButton: {
    width: touch.min,
    height: touch.min,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: touch.gap,
  },
  secondaryButton: {
    minHeight: touch.min,
    borderRadius: radius.button,
    paddingHorizontal: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
  },
  secondaryButtonText: {
    ...type.label,
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: radius.button,
    paddingHorizontal: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
  },
  visitButton: {
    flex: 1,
  },
  primaryButtonText: {
    ...type.label,
  },
  stateCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: radius.card,
    padding: space.xl,
    alignItems: 'center',
    gap: space.md,
  },
  stateTitle: {
    ...type.title,
  },
  stateBody: {
    ...type.body,
    textAlign: 'center',
  },
});
