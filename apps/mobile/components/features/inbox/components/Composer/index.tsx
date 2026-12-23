import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, TextInput, TouchableOpacity, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from 'i18next';
import { Button, Icon, IconButton, Text } from '@/components/shared/ui';
import { showActions } from '@/components/shared/wrappers';
import { COLORS } from '@/constants/Colors';
import GLOBAL_STYLES from '@/constants/GlobalStyles';
import Spacing from '@/constants/Spacing';
import { formatFileSize } from '@/utils/format';
import { theme } from '@/utils/getTheme';
import useComposer from '../../hooks/useComposer';
import { formatClock, ltrIsolate } from '../../utils';
import QuickReplyPicker from '../QuickReplyPicker';
import SenderNumberSheet from '../SenderNumberSheet';
import TemplateSheet from '../TemplateSheet';
import { ComposerProps } from './types';
import styles from './styles';

const SENDER_KEYS = {
  USER: 'INBOX_SENDER_CUSTOMER',
  ADMIN: 'INBOX_SENDER_YOU_TEAM',
  AGENT: 'INBOX_AI_AGENT',
} as const;

/** Pulsing "recording" dot (static when the system asks for reduced motion). */
function RecordingDot() {
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.set(
      withRepeat(
        withTiming(0.25, { duration: 600, reduceMotion: ReduceMotion.System }),
        -1,
        true,
        undefined,
        ReduceMotion.System
      )
    );
  }, [opacity]);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[styles.recordingDot, animatedStyle]} />;
}

/**
 * Reply box: text with "/" quick replies, attachments, voice notes, internal
 * notes, reply-to and sender number. When the WhatsApp 24h window has closed
 * it offers an approved template instead.
 */
export default function Composer({ conversation, replyTo, onClearReply }: ComposerProps) {
  const insets = useSafeAreaInsets();
  const composer = useComposer({ conversation, replyTo, onSent: onClearReply });
  const [isQuickRepliesOpen, setIsQuickRepliesOpen] = useState(false);
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const [isNumbersOpen, setIsNumbersOpen] = useState(false);
  const { voice, attachment } = composer;
  const isExpired = conversation.channel === 'WHATSAPP' && conversation.windowExpired;
  const bottomPadding = { paddingBottom: Math.max(insets.bottom, Spacing.x2) };

  const openAttachMenu = async () => {
    const key = await showActions({
      title: 'INBOX_ATTACH',
      autoTranslateTitle: true,
      actions: [
        { key: 'library', label: 'INBOX_ATTACH_GALLERY', icon: 'image' },
        { key: 'camera', label: 'INBOX_ATTACH_CAMERA', icon: 'camera' },
        { key: 'document', label: 'INBOX_ATTACH_DOCUMENT', icon: 'paperclip' },
        { key: 'quick', label: 'INBOX_QUICK_REPLIES', icon: 'zap' },
      ],
    });
    if (key === 'library' || key === 'camera') await composer.pickImage(key);
    if (key === 'document') await composer.pickDocument();
    if (key === 'quick') setIsQuickRepliesOpen(true);
  };

  const sheets = (
    <>
      <QuickReplyPicker
        isVisible={isQuickRepliesOpen}
        onClose={() => setIsQuickRepliesOpen(false)}
        onPick={(reply) => {
          composer.applyQuickReply(reply);
          setIsQuickRepliesOpen(false);
        }}
      />
      <TemplateSheet
        isVisible={isTemplatesOpen}
        onClose={() => setIsTemplatesOpen(false)}
        conversationId={conversation.id}
        senderNumberId={composer.hasNumberChoice ? composer.senderNumberId : undefined}
      />
      <SenderNumberSheet
        isVisible={isNumbersOpen}
        onClose={() => setIsNumbersOpen(false)}
        numbers={conversation.senderNumbers}
        selectedId={composer.senderNumberId}
        onSelect={composer.setSenderNumberId}
      />
    </>
  );

  if (isExpired && !composer.isNoteMode) {
    return (
      <View style={[styles.container, bottomPadding]}>
        <View style={styles.expired}>
          <View style={styles.expiredHeader}>
            <Icon name="hourglass" size={18} color="warning" />
            <View style={styles.expiredText}>
              <Text variant="sm" color="warning" fontFamily="font700">
                INBOX_WINDOW_EXPIRED_TITLE
              </Text>
              <Text variant="xsm" color="body">
                INBOX_WINDOW_EXPIRED_DESCRIPTION
              </Text>
            </View>
          </View>
          <View style={styles.expiredActions}>
            <View style={styles.expiredAction}>
              <Button
                title="INBOX_SEND_APPROVED_TEMPLATE"
                size="sm"
                isFullWidth
                onPress={() => setIsTemplatesOpen(true)}
              />
            </View>
            <View style={styles.expiredAction}>
              <Button
                title="INBOX_INTERNAL_NOTE"
                size="sm"
                variant="outlined"
                isFullWidth
                prefix={<Icon name="stickyNote" size={16} color="primary" />}
                onPress={() => composer.setIsNoteMode(true)}
              />
            </View>
          </View>
        </View>
        {sheets}
      </View>
    );
  }

  const showMic = !composer.isNoteMode && !composer.canSend;

  return (
    <View style={[styles.container, bottomPadding]}>
      {!!replyTo && !composer.isNoteMode && (
        <View style={styles.strip}>
          <Icon name="reply" size={16} color="action" />
          <View style={styles.stripBody}>
            <Text variant="xsm" color="primary" fontFamily="font700">
              {SENDER_KEYS[replyTo.senderType]}
            </Text>
            <Text variant="xsm" color="body" autoTranslate={false} numberOfLines={1}>
              {replyTo.content || t('INBOX_PREVIEW_ATTACHMENT')}
            </Text>
          </View>
          <IconButton
            icon="closeIcon"
            onPress={onClearReply}
            accessibilityLabel="INBOX_CANCEL_REPLY"
          />
        </View>
      )}

      {composer.isNoteMode && (
        <View style={[styles.strip, styles.noteStrip]}>
          <Icon name="stickyNote" size={16} color="warning" />
          <View style={styles.stripBody}>
            <Text variant="xsm" color="warning" fontFamily="font700">
              INBOX_INTERNAL_NOTE
            </Text>
            <Text variant="xsm" color="body">
              INBOX_INTERNAL_NOTE_HINT
            </Text>
          </View>
        </View>
      )}

      {!!attachment && !composer.isNoteMode && (
        <View style={styles.strip}>
          {attachment.kind === 'image' ? (
            <Image source={{ uri: attachment.file.uri }} style={styles.thumb} />
          ) : (
            <Icon name="fileText" size={22} color="action" />
          )}
          <View style={styles.stripBody}>
            <Text variant="sm" autoTranslate={false} numberOfLines={1}>
              {attachment.file.name}
            </Text>
            {!!attachment.size && (
              <Text variant="xsm" color="caption" autoTranslate={false}>
                {formatFileSize(attachment.size)}
              </Text>
            )}
          </View>
          <IconButton
            icon="trash2"
            tone="danger"
            onPress={composer.clearAttachment}
            accessibilityLabel="INBOX_REMOVE_ATTACHMENT"
          />
        </View>
      )}

      {composer.hasNumberChoice && !composer.isNoteMode && (
        <TouchableOpacity
          style={styles.numberChip}
          onPress={() => setIsNumbersOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={t('INBOX_SEND_FROM_NUMBER')}
        >
          <Icon name="smartphone" size={12} color="caption" />
          <Text variant="xsm" color="body" autoTranslate={false}>
            {`${t('INBOX_FROM_NUMBER')} ${
              composer.senderNumber?.label || ltrIsolate(composer.senderNumber?.phone ?? '')
            }`}
          </Text>
          <Icon name="chevronDown" size={12} color="caption" />
        </TouchableOpacity>
      )}

      {voice.isRecording ? (
        <View style={styles.row}>
          <IconButton
            icon="trash2"
            tone="danger"
            onPress={() => void voice.cancel()}
            accessibilityLabel="INBOX_CANCEL_RECORDING"
          />
          <View style={styles.recording} accessibilityLiveRegion="polite">
            <RecordingDot />
            <Text variant="sm" color="danger" fontFamily="font600" autoTranslate={false}>
              {`${t('INBOX_RECORDING')} ${formatClock(voice.elapsedSec)}`}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.sendButton}
            onPress={() => void composer.sendVoice()}
            disabled={composer.isSending}
            accessibilityRole="button"
            accessibilityLabel={t('INBOX_SEND_VOICE')}
          >
            {composer.isSending ? (
              <ActivityIndicator size="small" color={COLORS[theme].icon.onAction} />
            ) : (
              <View style={GLOBAL_STYLES.flipInArabic}>
                <Icon name="send" size={18} color="onAction" />
              </View>
            )}
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.row}>
          <TouchableOpacity
            style={[styles.tool, composer.isNoteMode && styles.toolActive]}
            onPress={() => composer.setIsNoteMode(!composer.isNoteMode)}
            accessibilityRole="switch"
            accessibilityState={{ checked: composer.isNoteMode }}
            accessibilityLabel={t('INBOX_INTERNAL_NOTE')}
          >
            <Icon name="stickyNote" size={20} color={composer.isNoteMode ? 'warning' : 'caption'} />
          </TouchableOpacity>
          {!composer.isNoteMode && (
            <TouchableOpacity
              style={styles.tool}
              onPress={() => void openAttachMenu()}
              accessibilityRole="button"
              accessibilityLabel={t('INBOX_ATTACH')}
            >
              <Icon name="paperclip" size={20} color="caption" />
            </TouchableOpacity>
          )}
          <View style={[styles.inputWrap, composer.isNoteMode && styles.inputWrapNote]}>
            <TextInput
              style={styles.input}
              value={composer.text}
              multiline
              placeholder={t(
                composer.isNoteMode
                  ? 'INBOX_NOTE_COMPOSER_PLACEHOLDER'
                  : 'INBOX_COMPOSER_PLACEHOLDER'
              )}
              placeholderTextColor={COLORS[theme].text.caption}
              allowFontScaling={false}
              accessibilityLabel={t('INBOX_COMPOSER_PLACEHOLDER')}
              onChangeText={(value) => {
                if (!composer.isNoteMode && value === '/') {
                  composer.setText('');
                  setIsQuickRepliesOpen(true);
                  return;
                }
                composer.setText(value);
              }}
            />
          </View>
          {showMic ? (
            <TouchableOpacity
              style={styles.sendButton}
              onPress={() => void voice.start()}
              accessibilityRole="button"
              accessibilityLabel={t('INBOX_RECORD_VOICE')}
            >
              <Icon name="mic" size={20} color="onAction" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.sendButton, !composer.canSend && styles.sendDisabled]}
              onPress={() => void composer.send()}
              disabled={!composer.canSend || composer.isSending}
              accessibilityRole="button"
              accessibilityLabel={t(composer.isNoteMode ? 'INBOX_SAVE_NOTE' : 'SEND')}
            >
              {composer.isSending ? (
                <ActivityIndicator size="small" color={COLORS[theme].icon.onAction} />
              ) : (
                <View style={GLOBAL_STYLES.flipInArabic}>
                  <Icon name={composer.isNoteMode ? 'check' : 'send'} size={18} color="onAction" />
                </View>
              )}
            </TouchableOpacity>
          )}
        </View>
      )}
      {sheets}
    </View>
  );
}
