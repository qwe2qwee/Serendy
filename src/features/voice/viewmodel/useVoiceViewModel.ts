import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import { getAnalyticsSessionId, trackEvent } from '@/lib/analytics';
import { triggerErrorHaptic, triggerLightHaptic } from '@/lib/haptics';

/** All required states from Product Blueprint 5.5 & Design Identity 6.5. */
export type VoiceStatus =
  | 'idle'
  | 'recording'
  | 'review'
  | 'permission_denied'
  | 'no_speech'
  | 'cancelled'
  | 'failed'
  | 'unsupported_language'
  | 'offline';

export interface VoiceViewModel {
  status: VoiceStatus;
  transcript: string;
  onChangeTranscript: (text: string) => void;
  onToggleDemoRecording: () => void;
  onSimulateState: (nextStatus: VoiceStatus) => void;
  onResetToIdle: () => void;
  onSubmitSearch: () => void;
  onClose: () => void;
}

/** ViewModel for Voice Input FormSheet (MB 5.5, DI 6.5 & 11.3). */
export function useVoiceViewModel(): VoiceViewModel {
  const router = useRouter();
  const [status, setStatus] = useState<VoiceStatus>('idle');
  const [transcript, setTranscript] = useState('');

  const onToggleDemoRecording = useCallback(() => {
    void triggerLightHaptic();
    if (status === 'recording') {
      setStatus('review');
      setTranscript('bag under 80');
      return;
    }
    trackEvent('voice_search_started', { session_id: getAnalyticsSessionId() });
    setStatus('recording');
  }, [status]);

  const onSimulateState = useCallback((nextStatus: VoiceStatus) => {
    setStatus(nextStatus);
    if (
      nextStatus === 'permission_denied' ||
      nextStatus === 'no_speech' ||
      nextStatus === 'failed' ||
      nextStatus === 'unsupported_language' ||
      nextStatus === 'offline'
    ) {
      void triggerErrorHaptic();
    }
  }, []);

  const onResetToIdle = useCallback(() => {
    setStatus('idle');
    setTranscript('');
  }, []);

  const onSubmitSearch = useCallback(() => {
    const query = transcript.trim();
    router.dismissTo({
      pathname: '/search',
      params: query ? { q: query } : undefined,
    });
  }, [router, transcript]);

  const onClose = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }, [router]);

  return {
    status,
    transcript,
    onChangeTranscript: setTranscript,
    onToggleDemoRecording,
    onSimulateState,
    onResetToIdle,
    onSubmitSearch,
    onClose,
  };
}
