import type { Money } from '@/types/product';

/**
 * Formats a Money object (decimal string + ISO 4217 currency code) according to locale.
 * Keeps numeric parsing isolated for display without altering source precision.
 */
export function formatMoney(money: Money, locale?: string): string {
  const parsed = Number(money.amount);
  if (!Number.isFinite(parsed)) {
    return `${money.amount} ${money.currency}`;
  }

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: money.currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(parsed);
  } catch {
    return `${parsed.toFixed(2)} ${money.currency}`;
  }
}
