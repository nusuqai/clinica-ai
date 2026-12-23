import { Image, Linking, Pressable, TouchableOpacity, View } from 'react-native';
import { t } from 'i18next';
import { SenderType } from '@/apis/@types/common';
import { ThreadMessage } from '@/apis/services/inbox/types';
import { Icon, Text } from '@/components/shared/ui';
import { formatTime } from '@/utils/format';
import { ltrIsolate } from '../../utils';
import VoiceMessage from '../VoiceMessage';
import { MessageBubbleProps } from './types';
import styles from './styles';

const SENDER_LABEL: Record<SenderType, string> = {
  USER: 'INBOX_SENDER_CUSTOMER',
  ADMIN: 'INBOX_SENDER_YOU_TEAM',
  AGENT: 'INBOX_AI_AGENT',
};

function DeliveryIcon({ message, isOnAction }: { message: ThreadMessage; isOnAction: boolean }) {
  if (message.senderType === 'USER') return null;
  const color = isOnAction ? 'onAction' : 'caption';
  if (message.deliveryStatus === 'QUEUED') return <Icon name="clock" size={12} color={color} />;
  if (message.deliveryStatus === 'FAILED')
    return <Icon name="circleAlert" size={12} color="danger" />;
  return <Icon name={message.isRead ? 'checkCheck' : 'check'} size={12} color={color} />;
}

/** Media / text body of a message. */
function MessageBody({
  message,
  isOnAction,
  onOpenImage,
}: {
  message: ThreadMessage;
  isOnAction: boolean;
  onOpenImage: (uri: string) => void;
}) {
  const { metadata } = message;
  const textColor = isOnAction ? 'onAction' : 'heading';
  const caption = metadata?.caption || (metadata?.type !== 'text' ? message.content : '');
  const text = metadata?.type && metadata.type !== 'text' ? caption : message.content;

  const textMarkup = !!text && (
    <Text variant="md" color={textColor} autoTranslate={false} selectable>
      {text}
    </Text>
  );

  switch (metadata?.type) {
    case 'image':
      return (
        <>
          {metadata.mediaUrl ? (
            <TouchableOpacity
              onPress={() => onOpenImage(metadata.mediaUrl as string)}
              accessibilityRole="imagebutton"
              accessibilityLabel={t('INBOX_OPEN_IMAGE')}
            >
              <Image source={{ uri: metadata.mediaUrl }} style={styles.image} resizeMode="cover" />
            </TouchableOpacity>
          ) : (
            <Text variant="sm" color={textColor}>
              INBOX_PREVIEW_IMAGE
            </Text>
          )}
          {textMarkup}
        </>
      );
    case 'sticker':
      return metadata.mediaUrl ? (
        <Image source={{ uri: metadata.mediaUrl }} style={styles.sticker} resizeMode="contain" />
      ) : (
        <Text variant="sm" color={textColor}>
          INBOX_PREVIEW_STICKER
        </Text>
      );
    case 'audio':
      return metadata.mediaUrl ? (
        <VoiceMessage
          uri={metadata.mediaUrl}
          durationSec={metadata.durationSec}
          isOnAction={isOnAction}
        />
      ) : (
        <Text variant="sm" color={textColor}>
          INBOX_PREVIEW_AUDIO
        </Text>
      );
    case 'document':
      return (
        <>
          <TouchableOpacity
            style={styles.file}
            disabled={!metadata.mediaUrl}
            onPress={() => metadata.mediaUrl && void Linking.openURL(metadata.mediaUrl)}
            accessibilityRole="button"
            accessibilityLabel={`${t('OPEN')} ${metadata.fileName ?? ''}`}
          >
            <Icon name="fileText" size={22} color="action" />
            <Text
              variant="sm"
              color="heading"
              autoTranslate={false}
              numberOfLines={2}
              style={styles.fileName}
            >
              {metadata.fileName || t('INBOX_PREVIEW_DOCUMENT')}
            </Text>
            {!!metadata.mediaUrl && <Icon name="download" size={18} color="caption" />}
          </TouchableOpacity>
          {textMarkup}
        </>
      );
    case 'location':
      return (
        <View style={styles.sender}>
          <Icon name="mapPin" size={16} color={isOnAction ? 'onAction' : 'action'} />
          <Text variant="md" color={textColor} autoTranslate={false}>
            {message.content || t('INBOX_PREVIEW_LOCATION')}
          </Text>
        </View>
      );
    default:
      return textMarkup || null;
  }
}

/** One chat bubble: patient at the start, staff and AI at the end. */
export default function MessageBubble({ message, onLongPress, onOpenImage }: MessageBubbleProps) {
  const isIncoming = message.senderType === 'USER';
  const isAdmin = message.senderType === 'ADMIN';
  const isAgent = message.senderType === 'AGENT';
  const isOnAction = isAdmin;
  const reaction = message.metadata?.reaction;
  const numberCaption = isIncoming
    ? message.toNumber && `${t('INBOX_ARRIVED_AT')} ${ltrIsolate(message.toNumber)}`
    : message.fromNumber && `${t('INBOX_SENT_FROM')} ${ltrIsolate(message.fromNumber)}`;

  return (
    <View style={[styles.wrap, isIncoming ? styles.wrapStart : styles.wrapEnd]}>
      <Pressable
        style={({ pressed }) => [
          styles.bubble,
          isIncoming && styles.user,
          isAdmin && styles.admin,
          isAgent && styles.agent,
          pressed && styles.pressed,
        ]}
        onLongPress={() => onLongPress(message)}
        delayLongPress={300}
        accessibilityHint={t('INBOX_MESSAGE_ACTIONS_HINT')}
        accessibilityActions={[{ name: 'longpress', label: t('MORE_ACTIONS') }]}
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === 'longpress') onLongPress(message);
        }}
      >
        {!isIncoming && (
          <View style={styles.sender}>
            {isAgent && <Icon name="bot" size={12} color="action" />}
            <Text
              variant="xsm"
              fontFamily="font700"
              color={isAgent ? 'primary' : 'onAction'}
              autoTranslate={false}
              numberOfLines={1}
            >
              {message.senderName || t(SENDER_LABEL[message.senderType])}
            </Text>
          </View>
        )}

        {!!message.replyTo && (
          <View style={styles.quote}>
            <Text variant="xsm" color="primary" fontFamily="font700">
              {SENDER_LABEL[message.replyTo.senderType]}
            </Text>
            <Text variant="xsm" color="body" autoTranslate={false} numberOfLines={2}>
              {message.replyTo.content}
            </Text>
          </View>
        )}

        <MessageBody message={message} isOnAction={isOnAction} onOpenImage={onOpenImage} />

        <View style={styles.footer}>
          <Text variant="xsm" color={isOnAction ? 'onAction' : 'caption'} autoTranslate={false}>
            {formatTime(message.createdAt)}
          </Text>
          <DeliveryIcon message={message} isOnAction={isOnAction} />
        </View>
      </Pressable>

      {!!reaction && (
        <View style={styles.reaction}>
          <Text variant="sm" autoTranslate={false}>
            {reaction}
          </Text>
        </View>
      )}

      {message.deliveryStatus === 'FAILED' && !isIncoming && (
        <View style={styles.failed}>
          <Icon name="circleAlert" size={12} color="danger" />
          <Text variant="xsm" color="danger">
            INBOX_SEND_FAILED
          </Text>
        </View>
      )}

      {!!numberCaption && (
        <Text variant="xsm" color="caption" autoTranslate={false}>
          {numberCaption}
        </Text>
      )}

      {message.notes.length > 0 && (
        <View style={styles.notes}>
          {message.notes.map((note) => (
            <View key={note.id} style={styles.note}>
              <Icon
                name={note.visibility === 'PRIVATE' ? 'lock' : 'stickyNote'}
                size={12}
                color="warning"
              />
              <Text variant="xsm" color="heading" autoTranslate={false} style={styles.noteText}>
                {`${note.authorName}: ${note.content}`}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
