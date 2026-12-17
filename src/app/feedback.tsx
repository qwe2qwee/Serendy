import { useLocalSearchParams } from 'expo-router';

import { FeedbackSheetView } from '@/features/feedback/view/FeedbackSheetView';
import { useFeedbackViewModel } from '@/features/feedback/viewmodel/useFeedbackViewModel';

/** Thin Expo Router route adapter for `/feedback` FormSheet. */
export default function FeedbackRoute() {
  const { screen } = useLocalSearchParams<{ screen?: string }>();
  const viewModel = useFeedbackViewModel(screen);
  return <FeedbackSheetView {...viewModel} />;
}
