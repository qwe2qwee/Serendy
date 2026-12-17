import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

export type VoiceStatus =
  | 'idle'
  | 'recording'
  | 'review'
  | 'permission_denied'
  | 'no_speech'
  | 'failed';

export interface VoiceViewModel {
  status: VoiceStatus;
  transcript: string;
  onChangeTranscript: (text: string) => void;
  onStartDemoRecording: () => void;
  onSubmitSearch: () => void;
  onClose: () => void;
}

/** ViewModel for Voice Input FormSheet (MB 5.5, DI 11.3). */
export function useVoiceViewModel(): VoiceViewModel {
  const router = useRouter();
  const [status, setStatus] = useState<VoiceStatus>('idle');
  const [transcript, setTranscript] = useState('');

  const onStartDemoRecording = useCallback(() => {
    if (status === 'recording') {
      setStatus('review');
      setTranscript('leather bag');
      return;
    }
    setStatus('recording');
  }, [status]);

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
    onStartDemoRecording,
    onSubmitSearch,
    onClose,
  };
}
