import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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
import { brand, opacity, radius, space, touch, type, useTheme } from '@/theme';

const SWIPE_UP_THRESHOLD = -90;

/**
 * Pure presentational Discover Feed View (MB 5.1, DI 3.7, 6.1, 7.2, 11.1).
 * Supports vertical swipe-up alongside accessible buttons and top-bar Search + Voice + Settings.
 */
export function DiscoverView({
  uiState,
  partnerError,
  onNextCard,
  onResetFeed,
  onRetryFeed,
  onToggleSave,
  onOpenDetail,
  onVisitStore,
  onOpenSearch,
  onOpenVoice,
  onOpenSettings,
}: DiscoverViewModel) {
  const theme = useTheme();
  const translateY = useSharedValue(0);

  const panGesture = Gesture.Pan()
    .activeOffsetY([-12, 12])
    .onUpdate((event) => {
      if (event.translationY < 0) {
        translateY.value = event.translationY * 0.65;
      }
    })
    .onEnd((event) => {
      if (event.translationY < SWIPE_UP_THRESHOLD || event.velocityY < -800) {
        translateY.value = 0;
        runOnJS(onNextCard)();
      } else {
        translateY.value = withSpring(0);
      }
    });

  const animatedCardStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.root, { backgroundColor: theme.bg }]}>
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <View style={[styles.logoDotBox, { backgroundColor: brand.black }]}>
            <Image source={splashLogo} style={styles.logoDot} contentFit="contain" />
          </View>
          <Text style={[styles.brandName, { color: theme.textHeading }]}>Serendy</Text>
          <View style={[styles.demoBadge, { backgroundColor: theme.surface2 }]}>
            <Text style={[styles.demoBadgeText, { color: theme.textMuted }]}>DEMO</Text>
          </View>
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
            accessibilityLabel="Voice search"
            onPress={onOpenVoice}
            style={({ pressed }) => [
              styles.iconButton,
              {
                backgroundColor: theme.surface2,
                transform: [{ scale: pressed ? opacity.pressedScale : 1 }],
              },
            ]}
          >
            <SymbolView
              name={{ ios: 'mic', android: 'mic', web: 'mic' }}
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

      <View style={styles.stage}>
        {uiState.status === 'loading' ? (
          <View style={[styles.skeletonCard, { backgroundColor: theme.surface2 }]}>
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
        ) : null}

        {uiState.status === 'ready' ? (
          <View style={styles.feedContent}>
            <GestureDetector gesture={panGesture}>
              <Animated.View style={[styles.cardShell, animatedCardStyle]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${uiState.currentItem.title}, ${uiState.formattedPrice}, ${uiState.currentItem.merchant.name}. Open details`}
                  onPress={onOpenDetail}
                  style={[styles.card, { backgroundColor: theme.surface1 }]}
                >
                  <ProductVisual
                    url={uiState.currentItem.image.url}
                    title={uiState.currentItem.title}
                    isDemo={uiState.currentItem.isDemo}
                  />

                  <LinearGradient
                    colors={['transparent', theme.scrim]}
                    locations={[0, 1]}
                    style={styles.cardOverlay}
                  >
                    <View style={styles.cardMetaRow}>
                      <Text numberOfLines={1} style={[styles.merchantText, { color: brand.slate }]}>
                        {uiState.currentItem.brand
                          ? `${uiState.currentItem.brand} · ${uiState.currentItem.merchant.name}`
                          : uiState.currentItem.merchant.name}
                      </Text>
                      <Text style={[styles.counterText, { color: brand.slate }]}>
                        {uiState.position}/{uiState.totalCount}
                      </Text>
                    </View>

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
              </Animated.View>
            </GestureDetector>

            {uiState.showSwipeHint ? (
              <Text style={[styles.hintText, { color: theme.textMuted }]}>
                Swipe up or tap Next for the next product · Tap card for details
              </Text>
            ) : null}

            {partnerError ? (
              <Text style={[styles.errorNotice, { color: theme.danger }]}>{partnerError}</Text>
            ) : null}

            <View style={styles.actionBar}>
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
                accessibilityLabel={
                  uiState.currentItem.saved ? 'Remove from saved' : 'Save product'
                }
                accessibilityState={{ selected: uiState.currentItem.saved }}
                onPress={onToggleSave}
                style={({ pressed }) => [
                  styles.iconButtonLarge,
                  {
                    backgroundColor: pressed ? theme.surface3 : theme.surface2,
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
                  size={20}
                  tintColor={uiState.currentItem.saved ? theme.accentText : theme.textBody}
                />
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
  demoBadge: {
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
  },
  demoBadgeText: {
    ...type.caption,
    fontWeight: '600',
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
    maxWidth: 440,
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
    maxWidth: 440,
    gap: space.sm,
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
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  merchantText: {
    ...type.caption,
    flex: 1,
  },
  counterText: {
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
    marginTop: space.xs,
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
  iconButtonLarge: {
    width: touch.min,
    height: touch.min,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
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
