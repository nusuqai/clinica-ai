import dayjs from 'dayjs';
import { t } from 'i18next';
import { ConversationLastMessage, ConversationListItem } from '@/apis/services/inbox/types';
import { MESSAGE_TYPE_PREVIEW } from './constants';

/** WhatsApp name, then the website user's name, then the phone number. */
export function getContactName(
  conversation: Pick<ConversationListItem, 'whatsappName' | 'userName' | 'whatsappPhone'>
) {
  return (
    conversation.whatsappName ||
    conversation.userName ||
    conversation.whatsappPhone ||
    t('INBOX_UNKNOWN_CONTACT')
  );
}

/** "أنت: …" / "<agent>: …" for outgoing messages, the content (or media label) otherwise. */
export function getLastMessagePreview(message: ConversationLastMessage | null) {
  if (!message) return t('INBOX_NO_MESSAGES_YET');
  const media = MESSAGE_TYPE_PREVIEW[message.type] ?? MESSAGE_TYPE_PREVIEW.text;
  const body = message.content?.trim() || (media.label ? t(media.label) : '');
  if (message.senderType === 'ADMIN') return `${t('INBOX_YOU_PREFIX')}: ${body}`;
  if (message.senderType === 'AGENT') {
    return `${message.senderName || t('INBOX_AI_AGENT')}: ${body}`;
  }
  return body;
}

/** "1:05" from seconds. */
export function formatClock(totalSeconds: number) {
  const seconds = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

/** "اليوم" / "أمس" / a date, for day dividers in the thread. */
export function formatDayLabel(value: string) {
  const date = dayjs(value);
  if (date.isSame(dayjs(), 'day')) return t('TODAY');
  if (date.isSame(dayjs().subtract(1, 'day'), 'day')) return t('INBOX_YESTERDAY');
  return date.format('dddd D MMMM YYYY');
}

/** Keeps a phone number left-to-right inside Arabic text. */
export function ltrIsolate(value: string) {
  return `\u2066${value}\u2069`;
}
