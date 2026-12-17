import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import {
  parsePromptToFilters,
  queryDemoCatalogWithFilters,
} from '@/features/assistant/model/assistantParser';
import { useDemoCatalog, type DemoProductDetail } from '@/features/catalog/model/demoCatalogStore';
import { formatMoney } from '@/lib/localization';

export interface AssistantMessageItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  products?: { item: DemoProductDetail; formattedPrice: string }[];
}

const SUGGESTION_CHIPS = [
  'Bags under 100 EUR',
  'Coffee kettle for home',
  'Merino apparel',
];

export interface AssistantViewModel {
  inputText: string;
  messages: AssistantMessageItem[];
  suggestions: string[];
  onChangeInput: (value: string) => void;
  onSubmitPrompt: (promptOverride?: string) => void;
  onOpenProduct: (productId: string) => void;
}

/** ViewModel for the In-App Assistant (MB 5.6, BB 7.5, DI 6.6). */
export function useAssistantViewModel(): AssistantViewModel {
  const router = useRouter();
  const { items } = useDemoCatalog();
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState<AssistantMessageItem[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Describe what you are looking for. Results come directly from verified catalog records.',
    },
  ]);

  const onSubmitPrompt = useCallback(
    (promptOverride?: string) => {
      const prompt = (promptOverride ?? inputText).trim();
      if (!prompt) {
        return;
      }

      const filters = parsePromptToFilters(prompt);
      const matched = queryDemoCatalogWithFilters(items, filters).map((item) => ({
        item,
        formattedPrice: formatMoney(item.price),
      }));

      const replyText =
        matched.length > 0
          ? `Found ${matched.length} available demo item(s) matching your criteria:`
          : 'No available demo items matched those filters. Try a broader category or higher budget.';

      const ts = Date.now().toString();
      setMessages((prev) => [
        ...prev,
        { id: `u-${ts}`, role: 'user', text: prompt },
        { id: `a-${ts}`, role: 'assistant', text: replyText, products: matched },
      ]);
      if (!promptOverride) {
        setInputText('');
      }
    },
    [inputText, items],
  );

  const onOpenProduct = useCallback(
    (productId: string) => {
      router.push({ pathname: '/product/[id]', params: { id: productId } });
    },
    [router],
  );

  return {
    inputText,
    messages,
    suggestions: SUGGESTION_CHIPS,
    onChangeInput: setInputText,
    onSubmitPrompt,
    onOpenProduct,
  };
}
