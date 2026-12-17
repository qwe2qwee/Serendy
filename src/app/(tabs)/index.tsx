import Head from 'expo-router/head';

import { DiscoverView } from '@/features/discover/view/DiscoverView';
import { useDiscoverViewModel } from '@/features/discover/viewmodel/useDiscoverViewModel';

/** Thin Expo Router route adapter for `/` (Discover Feed). */
export default function DiscoverRoute() {
  const viewModel = useDiscoverViewModel();
  return (
    <>
      <Head>
        <title>Discover · Serendy</title>
      </Head>
      <DiscoverView {...viewModel} />
    </>
  );
}
