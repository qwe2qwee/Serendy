import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { getAnalyticsSessionId, trackEvent } from '@/lib/analytics';
import { playSfx } from '@/lib/sfx';
import { haptic } from '@/theme';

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
  onToggleRecording: () => void;
  onSimulateState: (nextStatus: VoiceStatus) => void;
  onResetToIdle: () => void;
  onSubmitSearch: () => void;
  onClose: () => void;
}

/** Anything shorter than this is treated as "we heard nothing". */
const NO_SPEECH_MS = 500;

/** Real capture is mobile-only: MediaRecorder on the web writes WebM without duration metadata. */
const CAPTURE_SUPPORTED = Platform.OS !== 'web';

/**
 * Placeholder transcript until the speech-to-text contract lands. The capture
 * pipeline around it is real; only the transcription step is stubbed.
 */
const STUB_TRANSCRIPT = 'bag under 80';

/** ViewModel for Voice Input FormSheet (MB 5.5, DI 6.5 & 11.3). */
export function useVoiceViewModel(): VoiceViewModel {
  const router = useRouter();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [status, setStatus] = useState<VoiceStatus>('idle');
  const [transcript, setTranscript] = useState('');
  const startedAtRef = useRef(0);

  // A sheet can also be swipe-dismissed mid-recording, so release the recorder
  // and restore the shared audio session on unmount.
  useEffect(() => {
    return () => {
      if (recorder.isRecording) {
        void recorder.stop().catch(() => {});
      }
      void setAudioModeAsync({ allowsRecording: false, playsInSilentMode: false }).catch(() => {});
    };
  }, [recorder]);

  const reportError = useCallback((nextStatus: VoiceStatus) => {
    setStatus(nextStatus);
    void haptic.error();
    playSfx('error');
  }, []);

  const startRecording = useCallback(async () => {
    try {
      const { granted } = await requestRecordingPermissionsAsync();
      if (!granted) {
        reportError('permission_denied');
        return;
      }
      // Recording owns the audio session only while it is running, so SFX keep
      // following the silent switch the rest of the time.
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      startedAtRef.current = Date.now();
      trackEvent('voice_search_started', { session_id: getAnalyticsSessionId() });
      void haptic.record(true);
      setStatus('recording');
    } catch {
      reportError('failed');
    }
  }, [recorder, reportError]);

  const stopRecording = useCallback(async () => {
    try {
      await recorder.stop();
      const elapsedMs = Date.now() - startedAtRef.current;
      void haptic.record(false);
      if (elapsedMs < NO_SPEECH_MS) {
        reportError('no_speech');
        return;
      }
      setTranscript(STUB_TRANSCRIPT);
      setStatus('review');
    } catch {
      reportError('failed');
    } finally {
      void setAudioModeAsync({ allowsRecording: false, playsInSilentMode: false }).catch(() => {});
    }
  }, [recorder, reportError]);

  const onToggleRecording = useCallback(() => {
    if (!CAPTURE_SUPPORTED) {
      // Web follows the same states without a real capture.
      if (status === 'recording') {
        setTranscript(STUB_TRANSCRIPT);
        setStatus('review');
        return;
      }
      trackEvent('voice_search_started', { session_id: getAnalyticsSessionId() });
      void haptic.record(true);
      setStatus('recording');
      return;
    }
    if (status === 'recording') {
      void stopRecording();
    } else {
      void startRecording();
    }
  }, [startRecording, status, stopRecording]);

  const onSimulateState = useCallback(
    (nextStatus: VoiceStatus) => {
      if (
        nextStatus === 'permission_denied' ||
        nextStatus === 'no_speech' ||
        nextStatus === 'failed' ||
        nextStatus === 'unsupported_language' ||
        nextStatus === 'offline'
      ) {
        reportError(nextStatus);
        return;
      }
      setStatus(nextStatus);
    },
    [reportError]
  );

  const onResetToIdle = useCallback(() => {
    setStatus('idle');
    setTranscript('');
  }, []);

  const onSubmitSearch = useCallback(() => {
    playSfx('send');
    const query = transcript.trim();
    router.dismissTo({
      pathname: '/search',
      params: query ? { q: query } : undefined,
    });
  }, [router, transcript]);

  const onClose = useCallback(() => {
    // Dismissing mid-recording discards the capture instead of leaking a recorder.
    if (recorder.isRecording) {
      void recorder.stop().catch(() => {});
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }, [recorder, router]);

  return {
    status,
    transcript,
    onChangeTranscript: setTranscript,
    onToggleRecording,
    onSimulateState,
    onResetToIdle,
    onSubmitSearch,
    onClose,
  };
}
