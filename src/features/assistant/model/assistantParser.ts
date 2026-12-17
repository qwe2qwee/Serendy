import type { DemoProductDetail } from '@/features/catalog/model/demoCatalogStore';

export interface StructuredAssistantFilters {
  category?: string;
  maxPrice?: number;
  queryTerms: string[];
}

/**
 * Demo structured-filter extractor mirroring Backend Blueprint 7.5:
 * LLM/assistant extracts JSON filters only; matches come strictly from catalog records.
 */
export function parsePromptToFilters(prompt: string): StructuredAssistantFilters {
  const lower = prompt.toLowerCase();
  const maxPriceMatch = lower.match(/(?:under|below|<|less than)\s*(\d+(?:\.\d+)?)/);
  const maxPrice = maxPriceMatch ? Number(maxPriceMatch[1]) : undefined;

  let category: string | undefined;
  if (lower.includes('bag')) category = 'Bags';
  else if (lower.includes('knit') || lower.includes('sweater') || lower.includes('apparel')) {
    category = 'Apparel';
  } else if (lower.includes('kettle') || lower.includes('coffee') || lower.includes('home')) {
    category = 'Home';
  } else if (lower.includes('sunglass') || lower.includes('glasses')) category = 'Accessories';
  else if (lower.includes('sneaker') || lower.includes('shoe') || lower.includes('trail')) {
    category = 'Footwear';
  }

  const stopWords = new Set(['under', 'below', 'less', 'than', 'eur', 'chf', 'find', 'me', 'a']);
  const queryTerms = lower
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 2 && !stopWords.has(token) && !/^\d+$/.test(token));

  return { category, maxPrice, queryTerms };
}

export function queryDemoCatalogWithFilters(
  catalog: DemoProductDetail[],
  filters: StructuredAssistantFilters,
): DemoProductDetail[] {
  return catalog.filter((item) => {
    if (item.availability.status !== 'available') {
      return false;
    }
    if (filters.category && item.category !== filters.category) {
      return false;
    }
    if (filters.maxPrice !== undefined && Number(item.price.amount) > filters.maxPrice) {
      return false;
    }
    if (!filters.category && filters.queryTerms.length > 0) {
      const text = `${item.title} ${item.brand ?? ''} ${item.category} ${item.description}`.toLowerCase();
      return filters.queryTerms.some((term) => text.includes(term));
    }
    return true;
  });
}
