import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import {
  buildCatalogMatchReason,
  parsePromptToFilters,
  queryDemoCatalogWithFilters,
} from '@/features/assistant/model/assistantParser';
import { useDemoCatalog, type DemoProductDetail } from '@/features/catalog/model/demoCatalogStore';
import { formatMoney } from '@/lib/localization';

export interface AssistantProductResult {
  item: DemoProductDetail;
  formattedPrice: string;
  reason: string;
}

export interface AssistantMessageItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  products?: AssistantProductResult[];
}

const SUGGESTION_CHIPS = [
  'Bags under 100 EUR',
  'Coffee kettle for home',
  'Merino apparel',
];

const WELCOME_MESSAGE: AssistantMessageItem = {
  id: 'welcome',
  role: 'assistant',
  text: 'Describe what you are looking for. Results come directly from verified catalog records.',
};

export interface AssistantViewModel {
  inputText: string;
  messages: AssistantMessageItem[];
  suggestions: string[];
  showSuggestions: boolean;
  canResetConversation: boolean;
  onChangeInput: (value: string) => void;
  onSubmitPrompt: (promptOverride?: string) => void;
  onOpenProduct: (productId: string) => void;
  onResetConversation: () => void;
}

/** ViewModel for the In-App Assistant (MB 5.6, BB 7.5, DI 6.6). */
export function useAssistantViewModel(): AssistantViewModel {
  const router = useRouter();
  const { items, market } = useDemoCatalog();
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState<AssistantMessageItem[]>([WELCOME_MESSAGE]);

  const onSubmitPrompt = useCallback(
    (promptOverride?: string) => {
      const prompt = (promptOverride ?? inputText).trim();
      if (!prompt) {
        return;
      }

      const filters = parsePromptToFilters(prompt);
      const ts = Date.now().toString();
      const clarificationPrompt = filters.clarificationPrompt;

      if (filters.needsClarification && clarificationPrompt) {
        setMessages((prev) => [
          ...prev,
          { id: `u-${ts}`, role: 'user', text: prompt },
          { id: `a-${ts}`, role: 'assistant', text: clarificationPrompt },
        ]);
        if (!promptOverride) {
          setInputText('');
        }
        return;
      }

      const matched = queryDemoCatalogWithFilters(items, filters).map((item) => ({
        item,
        formattedPrice: formatMoney(item.price, market.locale),
        reason: buildCatalogMatchReason(item, filters),
      }));

      const replyText =
        matched.length > 0
          ? `Found ${matched.length} available demo item(s) matching your criteria:`
          : 'No available demo items matched those filters. Try a broader category or higher budget.';

      setMessages((prev) => [
        ...prev,
        { id: `u-${ts}`, role: 'user', text: prompt },
        { id: `a-${ts}`, role: 'assistant', text: replyText, products: matched },
      ]);
      if (!promptOverride) {
        setInputText('');
      }
    },
    [inputText, items, market.locale],
  );

  const onOpenProduct = useCallback(
    (productId: string) => {
      router.push({ pathname: '/product/[id]', params: { id: productId } });
    },
    [router],
  );

  const onResetConversation = useCallback(() => {
    setMessages([WELCOME_MESSAGE]);
    setInputText('');
  }, []);

  const canResetConversation = messages.some((message) => message.role === 'user');

  return {
    inputText,
    messages,
    suggestions: SUGGESTION_CHIPS,
    showSuggestions: messages.every((message) => message.role !== 'user'),
    canResetConversation,
    onChangeInput: setInputText,
    onSubmitPrompt,
    onOpenProduct,
    onResetConversation,
  };
}
