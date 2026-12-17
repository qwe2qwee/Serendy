import { SymbolView } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvailabilityBadge } from '@/components/AvailabilityBadge';
import { ProductVisual } from '@/components/ProductVisual';
import type { SavedViewModel } from '@/features/saved/viewmodel/useSavedViewModel';
import { imageChrome, opacity, radius, space, touch, type, useTheme } from '@/theme';

/** Presentational Saved Items grid with undo snackbar (DI 6.8 & 11). */
export function SavedView({
  cards,
  undoCandidateTitle,
  onRemoveSaved,
  onUndoRemove,
  onOpenProduct,
  onGoToDiscover,
}: SavedViewModel) {
  const theme = useTheme();

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.root, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={[styles.heading, { color: theme.textHeading }]}>Saved</Text>

        {cards.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.surface1 }]}>
            <SymbolView
              name={{ ios: 'heart', android: 'favorite_border', web: 'favorite_border' }}
              size={36}
              tintColor={theme.textMuted}
            />
            <Text style={[styles.emptyTitle, { color: theme.textHeading }]}>No saved items yet</Text>
            <Text style={[styles.emptyBody, { color: theme.textMuted }]}>
              Save products while exploring Discover to compare prices and stock later.
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Explore Discover"
              onPress={onGoToDiscover}
              style={({ pressed }) => [
                styles.primaryButton,
                {
                  backgroundColor: pressed ? theme.accentFillPressed : theme.accentFill,
                  transform: [{ scale: pressed ? opacity.pressedScale : 1 }],
                },
              ]}
            >
              <Text style={[styles.primaryButtonText, { color: theme.onAccentFill }]}>
                Explore Discover
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.grid}>
            {cards.map(({ item, formattedPrice }) => (
              <View key={item.productId} style={[styles.gridCard, { backgroundColor: theme.surface1 }]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${item.title}, ${formattedPrice}, ${item.merchant.name}. Open details`}
                  onPress={() => onOpenProduct(item.productId)}
                  style={({ pressed }) => [
                    styles.cardLink,
                    { transform: [{ scale: pressed ? opacity.pressedScale : 1 }] },
                  ]}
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
                    <Text style={[styles.price, { color: theme.textHeading }]}>
                      {formattedPrice}
                    </Text>
                    <AvailabilityBadge status={item.availability.status} />
                  </View>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${item.title} from saved`}
                  accessibilityState={{ selected: true }}
                  onPress={() => onRemoveSaved(item.productId, item.title)}
                  style={({ pressed }) => [
                    styles.heartPill,
                    {
                      backgroundColor: imageChrome.saveFill,
                      transform: [{ scale: pressed ? opacity.pressedScale : 1 }],
                    },
                  ]}
                >
                  <SymbolView
                    name={{ ios: 'heart.fill', android: 'favorite', web: 'favorite' }}
                    size={18}
                    tintColor={theme.accentOnImage}
                  />
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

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
  scrollContent: {
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.xxl,
    gap: space.md,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  heading: {
    ...type.display,
  },
  emptyCard: {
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.md,
  },
  gridCard: {
    position: 'relative',
    width: '48%',
    minWidth: 150,
    maxWidth: 296,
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
