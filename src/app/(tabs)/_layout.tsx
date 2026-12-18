import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { StyleSheet } from 'react-native';

import { SerendyTabBar } from '@/components/navigation/SerendyTabBar';
import {
  SerendyTabButton,
  type SerendyTabIconConfig,
} from '@/components/navigation/SerendyTabButton';
import { useDemoCatalog } from '@/features/catalog/model/demoCatalogStore';
import { useIsWideWeb } from '@/lib/layout';
import { useTheme } from '@/theme';

const TAB_ICONS: Record<'discover' | 'search' | 'saved' | 'assistant', SerendyTabIconConfig> = {
  discover: {
    iosDefault: 'safari',
    iosSelected: 'safari.fill',
    androidDefault: 'explore',
    androidSelected: 'explore',
  },
  search: {
    iosDefault: 'magnifyingglass',
    iosSelected: 'magnifyingglass',
    androidDefault: 'search',
    androidSelected: 'search',
  },
  saved: {
    iosDefault: 'heart',
    iosSelected: 'heart.fill',
    androidDefault: 'favorite_border',
    androidSelected: 'favorite',
  },
  assistant: {
    iosDefault: 'sparkles',
    iosSelected: 'sparkles',
    androidDefault: 'auto_awesome',
    androidSelected: 'auto_awesome',
  },
};

/**
 * Custom Tab Navigator using expo-router/ui.
 * Phone: Discover, Saved, Assistant. Search stays a route opened from the Discover icon.
 * Wide web: the same destinations plus Search sit in a top bar.
 */
export default function TabsLayout() {
  const theme = useTheme();
  const { savedIds } = useDemoCatalog();
  const isWideWeb = useIsWideWeb();
  const itemLayout = isWideWeb ? 'inline' : 'stacked';

  const triggers = (
    <>
      <TabTrigger name="index" href="/" asChild>
        <SerendyTabButton label="Discover" icon={TAB_ICONS.discover} layout={itemLayout} />
      </TabTrigger>

      {isWideWeb ? (
        <TabTrigger name="search" href="/search" asChild>
          <SerendyTabButton label="Search" icon={TAB_ICONS.search} layout={itemLayout} />
        </TabTrigger>
      ) : (
        <TabTrigger
          name="search"
          href="/search"
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={styles.hiddenSearch}
        />
      )}

      <TabTrigger name="saved" href="/saved" asChild>
        <SerendyTabButton
          label="Saved"
          icon={TAB_ICONS.saved}
          layout={itemLayout}
          badgeCount={savedIds.size}
        />
      </TabTrigger>

      <TabTrigger name="assistant" href="/assistant" asChild>
        <SerendyTabButton label="Assistant" icon={TAB_ICONS.assistant} layout={itemLayout} />
      </TabTrigger>
    </>
  );

  return (
    <Tabs style={[styles.root, { backgroundColor: theme.bg }]}>
      {isWideWeb ? (
        <TabList asChild>
          <SerendyTabBar placement="top">{triggers}</SerendyTabBar>
        </TabList>
      ) : null}
      <TabSlot style={styles.slot} />
      {isWideWeb ? null : (
        <TabList asChild>
          <SerendyTabBar placement="bottom">{triggers}</SerendyTabBar>
        </TabList>
      )}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  /**
   * A screen must never push the tab bar off screen on short phones. `flex: 1` claims the
   * space left by the bar, and `minHeight: 0` lets it shrink below its content height
   * (web flex items default to `min-height: auto`).
   */
  slot: {
    flex: 1,
    minHeight: 0,
  },
  hiddenSearch: {
    position: 'absolute',
    width: 0,
    height: 0,
    opacity: 0,
    overflow: 'hidden',
  },
});
