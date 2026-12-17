import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { StyleSheet } from 'react-native';

import { SerendyTabBar } from '@/components/navigation/SerendyTabBar';
import {
  SerendyTabButton,
  type SerendyTabIconConfig,
} from '@/components/navigation/SerendyTabButton';
import { useDemoCatalog } from '@/features/catalog/model/demoCatalogStore';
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
 * Custom Tab Navigator using expo-router/ui (Tabs, TabSlot, TabList, TabTrigger).
 * Uses `asChild` + ref-forwarding SerendyTabBar & SerendyTabButton for full DI 6.4 fidelity.
 */
export default function TabsLayout() {
  const theme = useTheme();
  const { savedIds } = useDemoCatalog();

  return (
    <Tabs style={[styles.root, { backgroundColor: theme.bg }]}>
      <TabSlot />
      <TabList asChild>
        <SerendyTabBar>
          <TabTrigger name="index" href="/" asChild>
            <SerendyTabButton label="Discover" icon={TAB_ICONS.discover} />
          </TabTrigger>

          <TabTrigger name="search" href="/search" asChild>
            <SerendyTabButton label="Search" icon={TAB_ICONS.search} />
          </TabTrigger>

          <TabTrigger name="saved" href="/saved" asChild>
            <SerendyTabButton
              label="Saved"
              icon={TAB_ICONS.saved}
              badgeCount={savedIds.size}
            />
          </TabTrigger>

          <TabTrigger name="assistant" href="/assistant" asChild>
            <SerendyTabButton label="Assistant" icon={TAB_ICONS.assistant} />
          </TabTrigger>
        </SerendyTabBar>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
