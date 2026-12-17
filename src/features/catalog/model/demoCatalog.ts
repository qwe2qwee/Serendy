import type { FeedCardDto } from '@/features/discover/model/discoverMapper';
import type { AvailabilityStatus } from '@/types/product';

export type MarketCountry = 'FR' | 'BE' | 'CH';

export interface MarketOption {
  countryCode: MarketCountry;
  label: string;
  currencyCode: 'EUR' | 'CHF';
  locale: string;
}

export const SUPPORTED_MARKETS: MarketOption[] = [
  { countryCode: 'FR', label: 'France (EUR)', currencyCode: 'EUR', locale: 'fr-FR' },
  { countryCode: 'BE', label: 'Belgium (EUR)', currencyCode: 'EUR', locale: 'fr-BE' },
  { countryCode: 'CH', label: 'Switzerland (CHF)', currencyCode: 'CHF', locale: 'de-CH' },
];

export interface DemoProductDetailDto extends FeedCardDto {
  description: string;
  category: string;
  country_code: MarketCountry;
  affiliate_url: string;
  gallery_urls: string[];
  variants: {
    id: string;
    label: string;
    availability_status: AvailabilityStatus;
  }[];
  is_demo: true;
}

const NOW_ISO = '2026-12-17T18:00:00Z';
const STALE_ISO = '2026-12-15T10:00:00Z';

/**
 * Clearly-labeled demo catalog dataset (MB Section 6.1 & 8) used prior to Supabase integration.
 * Includes fresh available offers, a stale offer (unknown after freshness_ttl), and an unavailable offer
 * so every UI honesty rule can be verified end-to-end.
 */
export const DEMO_CATALOG: DemoProductDetailDto[] = [
  {
    product_id: 'demo-prod-1',
    offer_id: 'demo-offer-1',
    title: 'Minimalist Leather Crossbody Bag',
    brand: 'Atelier Nord',
    category: 'Bags',
    description:
      'Structured everyday crossbody bag in matte calfskin with adjustable strap and magnetic closure.',
    country_code: 'FR',
    affiliate_url: 'https://serendy.ai',
    image: { url: '', width: 800, height: 1000 },
    gallery_urls: ['', '', ''],
    price: { amount: '79.00', currency: 'EUR' },
    merchant: { id: 'demo-m-1', name: 'Maison Studio Paris' },
    availability: { status: 'available', checked_at: NOW_ISO },
    saved: false,
    variants: [
      { id: 'v1-s', label: 'Small', availability_status: 'available' },
      { id: 'v1-m', label: 'Standard', availability_status: 'available' },
    ],
    is_demo: true,
  },
  {
    product_id: 'demo-prod-2',
    offer_id: 'demo-offer-2',
    title: 'Merino Knit Oversized Crewneck',
    brand: 'Solvik',
    category: 'Apparel',
    description:
      'Breathable fine-gauge 100% merino wool knit tailored with relaxed dropped shoulders.',
    country_code: 'BE',
    affiliate_url: 'https://serendy.ai',
    image: { url: '', width: 800, height: 1000 },
    gallery_urls: ['', ''],
    price: { amount: '115.00', currency: 'EUR' },
    merchant: { id: 'demo-m-2', name: 'Antwerp Essentials' },
    availability: { status: 'available', checked_at: NOW_ISO },
    saved: true,
    variants: [
      { id: 'v2-s', label: 'S', availability_status: 'available' },
      { id: 'v2-m', label: 'M', availability_status: 'available' },
      { id: 'v2-l', label: 'L', availability_status: 'unavailable' },
    ],
    is_demo: true,
  },
  {
    product_id: 'demo-prod-3',
    offer_id: 'demo-offer-3',
    title: 'Brushed Steel Pour-Over Kettle',
    brand: 'Kanso',
    category: 'Home',
    description:
      'Precision gooseneck kettle with counterbalanced handle and matte black base for slow coffee.',
    country_code: 'CH',
    affiliate_url: 'https://serendy.ai',
    image: { url: '', width: 800, height: 1000 },
    gallery_urls: ['', '', ''],
    price: { amount: '64.50', currency: 'CHF' },
    merchant: { id: 'demo-m-3', name: 'Zurich Living' },
    availability: { status: 'available', checked_at: NOW_ISO },
    saved: false,
    variants: [],
    is_demo: true,
  },
  {
    product_id: 'demo-prod-4',
    offer_id: 'demo-offer-4',
    title: 'Polarized Acetate Sunglasses',
    brand: 'Verre',
    category: 'Accessories',
    description:
      'Hand-finished bio-acetate frame with UV400 polarized lenses and micro-hinge construction.',
    country_code: 'FR',
    affiliate_url: 'https://serendy.ai',
    image: { url: '', width: 800, height: 1000 },
    gallery_urls: [''],
    price: { amount: '139.00', currency: 'EUR' },
    merchant: { id: 'demo-m-4', name: 'Optique Lyon' },
    // Intentionally stale timestamp to test freshness_ttl -> 'unknown' honesty rule
    availability: { status: 'available', checked_at: STALE_ISO },
    saved: false,
    variants: [],
    is_demo: true,
  },
  {
    product_id: 'demo-prod-5',
    offer_id: 'demo-offer-5',
    title: 'Waterproof Trail Runner Sneakers',
    brand: 'Alpen',
    category: 'Footwear',
    description:
      'Lightweight Vibram-outsole runner built for wet city pavement and weekend trails.',
    country_code: 'CH',
    affiliate_url: 'https://serendy.ai',
    image: { url: '', width: 800, height: 1000 },
    gallery_urls: ['', ''],
    price: { amount: '148.00', currency: 'CHF' },
    merchant: { id: 'demo-m-5', name: 'Geneva Sport' },
    availability: { status: 'unavailable', checked_at: NOW_ISO },
    saved: false,
    variants: [
      { id: 'v5-41', label: 'EU 41', availability_status: 'unavailable' },
      { id: 'v5-42', label: 'EU 42', availability_status: 'unavailable' },
    ],
    is_demo: true,
  },
  {
    product_id: 'demo-prod-6',
    offer_id: 'demo-offer-6',
    title: 'Canvas Weekender Tote',
    brand: 'Atelier Nord',
    category: 'Bags',
    description:
      'Heavyweight waxed organic cotton tote with reinforced leather handles and interior sleeve.',
    country_code: 'FR',
    affiliate_url: 'https://serendy.ai',
    image: { url: '', width: 800, height: 1000 },
    gallery_urls: ['', ''],
    price: { amount: '92.00', currency: 'EUR' },
    merchant: { id: 'demo-m-1', name: 'Maison Studio Paris' },
    availability: { status: 'available', checked_at: NOW_ISO },
    saved: false,
    variants: [],
    is_demo: true,
  },
];

/** Default freshness TTL (24h) used in demo catalog until merchant freshness_ttl is fetched from Supabase. */
export const DEMO_FRESHNESS_TTL_MS = 24 * 60 * 60 * 1000;
