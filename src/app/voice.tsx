import Head from 'expo-router/head';

import { VoiceSheetView } from '@/features/voice/view/VoiceSheetView';
import { useVoiceViewModel } from '@/features/voice/viewmodel/useVoiceViewModel';

/** Thin Expo Router route adapter for `/voice` FormSheet. */
export default function VoiceRoute() {
  const viewModel = useVoiceViewModel();
  return (
    <>
      <Head>
        <title>Voice Search · Serendy</title>
      </Head>
      <VoiceSheetView {...viewModel} />
    </>
  );
}
