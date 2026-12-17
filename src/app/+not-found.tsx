import { useRouter } from 'expo-router';
import { useCallback } from 'react';

import { AppErrorFallbackView } from '@/components/AppErrorFallbackView';

/** Route adapter for unmatched paths in Expo Router. */
export default function NotFoundRoute() {
  const router = useRouter();

  const handleGoHome = useCallback(() => {
    router.replace('/');
  }, [router]);

  return (
    <AppErrorFallbackView
      title="Page not found"
      message="This screen does not exist or moved."
      actionLabel="Back to Discover"
      onAction={handleGoHome}
    />
  );
}
