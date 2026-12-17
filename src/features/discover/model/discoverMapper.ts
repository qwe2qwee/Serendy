import type { AvailabilityStatus, FeedCardItem } from '@/types/product';

/** Raw DTO returned by `get_feed_v1` / `search_products_v1` RPCs (Backend Blueprint 6.3). */
export interface FeedCardDto {
  product_id: string;
  offer_id: string;
  title: string;
  brand: string | null;
  image: {
    url: string;
    width: number | null;
    height: number | null;
  };
  price: {
    amount: string;
    currency: string;
  };
  merchant: {
    id: string;
    name: string;
  };
  availability: {
    status: AvailabilityStatus;
    checked_at: string | null;
  };
  saved: boolean;
}

/**
 * Resolves honest offer availability status without fabricating freshness.
 * Marks an otherwise 'available' offer as 'unknown' if checked_at exceeds freshnessTtlMs.
 */
export function resolveAvailabilityStatus(
  status: AvailabilityStatus,
  checkedAt: string | null,
  freshnessTtlMs?: number,
  nowMs: number = Date.now(),
): AvailabilityStatus {
  if (status !== 'available') {
    return status;
  }
  if (!checkedAt) {
    return 'unknown';
  }
  if (freshnessTtlMs !== undefined) {
    const checkedMs = Date.parse(checkedAt);
    if (!Number.isFinite(checkedMs) || nowMs - checkedMs > freshnessTtlMs) {
      return 'unknown';
    }
  }
  return 'available';
}

/** Maps a backend feed card DTO into a Serendy domain model. */
export function mapFeedCardDtoToDomain(
  dto: FeedCardDto,
  freshnessTtlMs?: number,
  nowMs: number = Date.now(),
): FeedCardItem {
  return {
    productId: dto.product_id,
    offerId: dto.offer_id,
    title: dto.title,
    brand: dto.brand,
    image: {
      url: dto.image.url,
      width: dto.image.width,
      height: dto.image.height,
    },
    price: {
      amount: dto.price.amount,
      currency: dto.price.currency,
    },
    merchant: {
      id: dto.merchant.id,
      name: dto.merchant.name,
    },
    availability: {
      status: resolveAvailabilityStatus(
        dto.availability.status,
        dto.availability.checked_at,
        freshnessTtlMs,
        nowMs,
      ),
      checkedAt: dto.availability.checked_at,
    },
    saved: dto.saved,
  };
}
