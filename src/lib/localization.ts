import type { AvailabilityStatus, Money } from '@/types/product';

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

/**
 * Honest freshness copy. "Verified" is reserved for an offer that is still available
 * inside its freshness window. Stale and unknown offers are never labeled verified.
 */
export function formatOfferFreshness(
  status: AvailabilityStatus,
  checkedAt: string | null,
  countryCode: string,
  nowMs: number = Date.now(),
): string {
  if (!checkedAt) {
    return `Freshness unknown · ${countryCode}`;
  }

  const checkedMs = Date.parse(checkedAt);
  if (!Number.isFinite(checkedMs)) {
    return `Freshness unknown · ${countryCode}`;
  }

  const phrase = relativePhrase(checkedMs, nowMs);
  if (status === 'available') {
    return `Verified ${phrase} · ${countryCode}`;
  }
  if (status === 'unavailable') {
    return `Unavailable · checked ${phrase} · ${countryCode}`;
  }
  return `Checked ${phrase} · not recently verified · ${countryCode}`;
}

function relativePhrase(checkedMs: number, nowMs: number): string {
  const minutes = Math.max(0, Math.round((nowMs - checkedMs) / 60000));
  if (minutes < 1) {
    return 'just now';
  }
  if (minutes < 60) {
    return `${minutes}m ago`;
  }
  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    return hours === 1 ? '1h ago' : `${hours}h ago`;
  }
  const days = Math.round(hours / 24);
  if (days === 1) {
    return 'yesterday';
  }
  if (days < 14) {
    return `${days}d ago`;
  }
  return 'earlier';
}
