import { useCallback, useState } from 'react';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { t } from 'i18next';
import HandleErrors from '@/utils/handleErrors';

export interface RecordedVoice {
  uri: string;
  durationSec: number;
}

interface UseVoiceRecorderReturn {
  isRecording: boolean;
  /** Elapsed recording time in seconds. */
  elapsedSec: number;
  start: () => Promise<void>;
  /** Stops and returns the recording (null when nothing was captured). */
  stop: () => Promise<RecordedVoice | null>;
  /** Stops and discards the recording. */
  cancel: () => Promise<void>;
}

/** Voice-note recording for the composer (expo-audio, high quality preset). */
export default function useVoiceRecorder(): UseVoiceRecorderReturn {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder, 250);
  const [isRecording, setIsRecording] = useState(false);

  const start = useCallback(async () => {
    const permission = await requestRecordingPermissionsAsync();
    if (!permission.granted) {
      HandleErrors(t('INBOX_MIC_PERMISSION_DENIED'));
      return;
    }
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setIsRecording(true);
    } catch {
      HandleErrors(t('INBOX_RECORDING_FAILED'));
    }
  }, [recorder]);

  const finish = useCallback(async () => {
    const durationSec = Math.round((recorder.getStatus().durationMillis ?? 0) / 1000);
    await recorder.stop();
    setIsRecording(false);
    await setAudioModeAsync({ allowsRecording: false });
    return { uri: recorder.uri, durationSec };
  }, [recorder]);

  const stop = useCallback(async () => {
    const { uri, durationSec } = await finish();
    return uri ? { uri, durationSec: Math.max(1, durationSec) } : null;
  }, [finish]);

  const cancel = useCallback(async () => {
    await finish();
  }, [finish]);

  return {
    isRecording,
    elapsedSec: isRecording ? Math.floor(state.durationMillis / 1000) : 0,
    start,
    stop,
    cancel,
  };
}
