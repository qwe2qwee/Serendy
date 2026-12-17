import { useLocalSearchParams } from 'expo-router';

import { SearchView } from '@/features/search/view/SearchView';
import { useSearchViewModel } from '@/features/search/viewmodel/useSearchViewModel';

/** Thin Expo Router route adapter for `/search`. */
export default function SearchRoute() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  const viewModel = useSearchViewModel(q);
  return <SearchView {...viewModel} />;
}
