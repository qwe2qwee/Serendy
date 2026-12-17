import { FeedbackSheetView } from '@/features/feedback/view/FeedbackSheetView';
import { useFeedbackViewModel } from '@/features/feedback/viewmodel/useFeedbackViewModel';

/** Thin Expo Router route adapter for `/feedback` FormSheet. */
export default function FeedbackRoute() {
  const viewModel = useFeedbackViewModel();
  return <FeedbackSheetView {...viewModel} />;
}
