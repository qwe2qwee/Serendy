// Core product contract types aligned with Docs/Serendy_Backend_Blueprint_AR.md (Section 6.3)

export type AvailabilityStatus = 'available' | 'unavailable' | 'unknown';

export interface Money {
  amount: string; // Decimal string from Postgres numeric(12,2)
  currency: string; // ISO 4217 currency code (e.g. 'EUR', 'CHF')
}

export interface ProductImage {
  url: string;
  width: number | null;
  height: number | null;
}

export interface MerchantSummary {
  id: string;
  name: string;
}

export interface OfferAvailability {
  status: AvailabilityStatus;
  checkedAt: string | null;
}

export interface FeedCardItem {
  productId: string;
  offerId: string;
  title: string;
  brand: string | null;
  image: ProductImage;
  price: Money;
  merchant: MerchantSummary;
  availability: OfferAvailability;
  saved: boolean;
}
