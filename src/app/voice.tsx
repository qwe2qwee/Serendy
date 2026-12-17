import { VoiceSheetView } from '@/features/voice/view/VoiceSheetView';
import { useVoiceViewModel } from '@/features/voice/viewmodel/useVoiceViewModel';

/** Thin Expo Router route adapter for `/voice` FormSheet. */
export default function VoiceRoute() {
  const viewModel = useVoiceViewModel();
  return <VoiceSheetView {...viewModel} />;
}
