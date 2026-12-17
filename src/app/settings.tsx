import Head from 'expo-router/head';

import { SettingsView } from '@/features/settings/view/SettingsView';
import { useSettingsViewModel } from '@/features/settings/viewmodel/useSettingsViewModel';

/** Thin Expo Router route adapter for `/settings`. */
export default function SettingsRoute() {
  const viewModel = useSettingsViewModel();
  return (
    <>
      <Head>
        <title>Settings · Serendy</title>
      </Head>
      <SettingsView {...viewModel} />
    </>
  );
}
