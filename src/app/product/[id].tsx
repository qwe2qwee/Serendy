import { useLocalSearchParams } from 'expo-router';

import { ProductDetailView } from '@/features/product/view/ProductDetailView';
import { useProductDetailViewModel } from '@/features/product/viewmodel/useProductDetailViewModel';

/** Thin Expo Router route adapter for `/product/[id]` (above tabs on Root Stack). */
export default function ProductDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const viewModel = useProductDetailViewModel(id);
  return <ProductDetailView {...viewModel} />;
}
