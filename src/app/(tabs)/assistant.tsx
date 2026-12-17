import Head from 'expo-router/head';

import { AssistantView } from '@/features/assistant/view/AssistantView';
import { useAssistantViewModel } from '@/features/assistant/viewmodel/useAssistantViewModel';

/** Thin Expo Router route adapter for `/assistant`. */
export default function AssistantRoute() {
  const viewModel = useAssistantViewModel();
  return (
    <>
      <Head>
        <title>Assistant · Serendy</title>
      </Head>
      <AssistantView {...viewModel} />
    </>
  );
}
