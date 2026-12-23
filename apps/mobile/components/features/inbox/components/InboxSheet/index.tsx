import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from 'i18next';
import { IconButton, Text } from '@/components/shared/ui';
import Spacing from '@/constants/Spacing';
import { InboxSheetProps } from './types';
import styles from './styles';

/**
 * Controlled bottom sheet for the inbox dialogs (assign, escalate, reminder,
 * labels, quick replies, templates). Keyboard-safe; tapping the backdrop closes it.
 */
export default function InboxSheet({
  isVisible,
  onClose,
  title,
  autoTranslateTitle = true,
  children,
  footer,
  isScrollable = true,
}: InboxSheetProps) {
  const insets = useSafeAreaInsets();
  const bottomPadding = { paddingBottom: Math.max(insets.bottom, Spacing.x3) };

  return (
    <Modal
      visible={isVisible}
      transparent
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('CLOSE')}
        />
        <View style={[styles.panel, !footer && bottomPadding]}>
          <View style={styles.handle} />
          {!!title && (
            <View style={styles.header}>
              <Text
                variant="H4"
                autoTranslate={autoTranslateTitle}
                numberOfLines={1}
                style={styles.title}
              >
                {title}
              </Text>
              <IconButton icon="closeIcon" onPress={onClose} accessibilityLabel="CLOSE" />
            </View>
          )}
          {isScrollable ? (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.content}
            >
              {children}
            </ScrollView>
          ) : (
            <View style={styles.content}>{children}</View>
          )}
          {!!footer && <View style={[styles.footer, bottomPadding]}>{footer}</View>}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
