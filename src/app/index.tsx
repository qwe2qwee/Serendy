import { DiscoverFoundationView } from '@/features/discover/view/DiscoverFoundationView';
import { useDiscoverPreviewViewModel } from '@/features/discover/viewmodel/useDiscoverPreviewViewModel';

/** Thin Expo Router route adapter binding Discover ViewModel to Discover View. */
export default function DiscoverRoute() {
  const viewModel = useDiscoverPreviewViewModel();
  return <DiscoverFoundationView {...viewModel} />;
}
