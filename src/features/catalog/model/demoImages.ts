import type { ImageProps } from 'expo-image';

/** Metro asset id or remote source accepted by expo-image. */
export type CatalogImageSource = NonNullable<ImageProps['source']>;

const DEMO_IMAGES: Record<string, CatalogImageSource> = {
  'demo-prod-1': require('@/assets/demo/leather-crossbody.jpg'),
  'demo-prod-2': require('@/assets/demo/merino-crewneck.jpg'),
  'demo-prod-3': require('@/assets/demo/pour-over-kettle.jpg'),
  'demo-prod-4': require('@/assets/demo/acetate-sunglasses.jpg'),
  'demo-prod-5': require('@/assets/demo/trail-runner.jpg'),
  'demo-prod-6': require('@/assets/demo/canvas-tote.jpg'),
};

/** Local demo photo when the catalog id is one of the bundled products. */
export function resolveDemoImageSource(productId: string): CatalogImageSource | null {
  return DEMO_IMAGES[productId] ?? null;
}

/**
 * Prefer a bundled demo photo. Remote https urls stay available for a later Supabase catalog.
 */
export function resolveCatalogImage(productId: string, url: string): CatalogImageSource | null {
  return resolveDemoImageSource(productId) ?? (url ? { uri: url } : null);
}
