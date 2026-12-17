import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

export type FeedbackCategory = 'bug' | 'ux' | 'catalog';

export interface FeedbackViewModel {
  category: FeedbackCategory;
  message: string;
  submitted: boolean;
  onSelectCategory: (category: FeedbackCategory) => void;
  onChangeMessage: (text: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

/** ViewModel for In-App Beta Feedback FormSheet (MB 5.13). */
export function useFeedbackViewModel(): FeedbackViewModel {
  const router = useRouter();
  const [category, setCategory] = useState<FeedbackCategory>('bug');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const onSubmit = useCallback(() => {
    if (!message.trim()) {
      return;
    }
    setSubmitted(true);
  }, [message]);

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
    submitted,
    onSelectCategory: setCategory,
    onChangeMessage: setMessage,
    onSubmit,
    onClose,
  };
}
