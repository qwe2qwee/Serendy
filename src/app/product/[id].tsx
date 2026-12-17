import { useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';

import { ProductDetailView } from '@/features/product/view/ProductDetailView';
import { useProductDetailViewModel } from '@/features/product/viewmodel/useProductDetailViewModel';

/** Thin Expo Router route adapter for `/product/[id]` (above tabs on Root Stack). */
export default function ProductDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const viewModel = useProductDetailViewModel(id);
  const pageTitle = viewModel.item ? `${viewModel.item.title} · Serendy` : 'Product · Serendy';
  return (
    <>
      <Head>
        <title>{pageTitle}</title>
      </Head>
      <ProductDetailView {...viewModel} />
    </>
  );
}
