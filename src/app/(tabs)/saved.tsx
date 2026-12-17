import Head from 'expo-router/head';

import { SavedView } from '@/features/saved/view/SavedView';
import { useSavedViewModel } from '@/features/saved/viewmodel/useSavedViewModel';

/** Thin Expo Router route adapter for `/saved`. */
export default function SavedRoute() {
  const viewModel = useSavedViewModel();
  return (
    <>
      <Head>
        <title>Saved · Serendy</title>
      </Head>
      <SavedView {...viewModel} />
    </>
  );
}
