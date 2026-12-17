import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import { getAppVersion, trackEvent } from '@/lib/analytics';

export type FeedbackCategory = 'bug' | 'ux' | 'catalog';

export interface FeedbackViewModel {
  category: FeedbackCategory;
  message: string;
  sourceScreen: string;
  appVersion: string;
  submitted: boolean;
  onSelectCategory: (category: FeedbackCategory) => void;
  onChangeMessage: (text: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

/** ViewModel for In-App Beta Feedback FormSheet (MB 5.13). */
export function useFeedbackViewModel(sourceScreen?: string): FeedbackViewModel {
  const router = useRouter();
  const [category, setCategory] = useState<FeedbackCategory>('bug');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const onSubmit = useCallback(() => {
    if (!message.trim()) {
      return;
    }
    trackEvent('feedback_submitted', { category });
    setSubmitted(true);
  }, [category, message]);

  const onClose = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }, [router]);

  return {
    category,
    message,
    sourceScreen: sourceScreen ?? 'app',
    appVersion: getAppVersion(),
    submitted,
    onSelectCategory: setCategory,
    onChangeMessage: setMessage,
    onSubmit,
    onClose,
  };
}
