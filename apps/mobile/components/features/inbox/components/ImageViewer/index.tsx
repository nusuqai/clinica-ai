import { Image, Modal, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from '@/components/shared/ui';
import Spacing from '@/constants/Spacing';
import { ImageViewerProps } from './types';
import styles from './styles';

/** Full-screen image preview for image messages. */
export default function ImageViewer({ uri, onClose }: ImageViewerProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={!!uri}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        {!!uri && <Image source={{ uri }} style={styles.image} resizeMode="contain" />}
        <View style={[styles.close, { top: insets.top + Spacing.x2 }]}>
          <IconButton icon="closeIcon" onPress={onClose} accessibilityLabel="CLOSE" />
        </View>
      </View>
    </Modal>
  );
}
