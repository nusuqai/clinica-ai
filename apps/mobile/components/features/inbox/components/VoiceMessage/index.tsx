import { useEffect } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { t } from 'i18next';
import { Icon, Text } from '@/components/shared/ui';
import { formatClock } from '../../utils';
import { VoiceMessageProps } from './types';
import styles from './styles';

/** Voice note player: play / pause, progress and time. */
export default function VoiceMessage({ uri, durationSec, isOnAction = false }: VoiceMessageProps) {
  const player = useAudioPlayer(uri);
  const status = useAudioPlayerStatus(player);
  const duration = status.duration || durationSec || 0;
  const progress = duration ? Math.min(1, status.currentTime / duration) : 0;

  useEffect(() => {
    // Rewind when the note finished so the next tap plays it again.
    if (status.didJustFinish) {
      player.pause();
      void player.seekTo(0);
    }
  }, [status.didJustFinish, player]);

  const toggle = () => {
    if (status.playing) {
      player.pause();
      return;
    }
    player.play();
  };

  return (
    <View style={styles.row}>
      <TouchableOpacity
        style={[styles.button, isOnAction && styles.buttonOnAction]}
        onPress={toggle}
        accessibilityRole="button"
        accessibilityLabel={t(status.playing ? 'INBOX_PAUSE_VOICE' : 'INBOX_PLAY_VOICE')}
      >
        <Icon
          name={status.playing ? 'pause' : 'play'}
          size={18}
          color={isOnAction ? 'primary' : 'onAction'}
        />
      </TouchableOpacity>
      <View style={styles.body}>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>
        <Text variant="xsm" color={isOnAction ? 'onAction' : 'caption'} autoTranslate={false}>
          {status.playing || status.currentTime > 0
            ? formatClock(status.currentTime)
            : formatClock(duration)}
        </Text>
      </View>
    </View>
  );
}
