import { iconsListType } from '@/@types/mainTypes';
import { InboxQuickFilter, LabelColor, MessageType } from '@/apis/services/inbox/types';

/**
 * Label colours. The colour is user data (each member picks one per label), so
 * the dot is drawn from this palette rather than from theme tokens. Mid-tone
 * shades read on both the light and the dark surfaces; text never uses them.
 */
export const LABEL_COLORS: Record<LabelColor, string> = {
  gray: '#6B7280',
  red: '#EF4444',
  orange: '#F97316',
  amber: '#F59E0B',
  green: '#22C55E',
  teal: '#14B8A6',
  blue: '#3B82F6',
  violet: '#8B5CF6',
  pink: '#EC4899',
  yellow: '#EAB308',
  lime: '#84CC16',
  cyan: '#06B6D4',
  indigo: '#6366F1',
  purple: '#A855F7',
  rose: '#F43F5E',
};

export const LABEL_COLOR_KEYS = Object.keys(LABEL_COLORS) as LabelColor[];

/** Resolves a stored colour key, falling back to gray for unknown values. */
export const getLabelHex = (color: string) =>
  LABEL_COLORS[color as LabelColor] ?? LABEL_COLORS.gray;

export const QUICK_FILTERS: { value: InboxQuickFilter; label: string }[] = [
  { value: 'ALL', label: 'INBOX_FILTER_ALL' },
  { value: 'NEEDS_REPLY', label: 'INBOX_FILTER_NEEDS_REPLY' },
  { value: 'UNREAD', label: 'INBOX_FILTER_UNREAD' },
  { value: 'ASSIGNED_TO_ME', label: 'INBOX_FILTER_ASSIGNED_TO_ME' },
  { value: 'PINNED', label: 'INBOX_FILTER_PINNED' },
  { value: 'REMINDERS', label: 'INBOX_FILTER_REMINDERS' },
  { value: 'ESCALATED', label: 'INBOX_FILTER_ESCALATED' },
];

/** Preview text for non-text messages in the list. */
export const MESSAGE_TYPE_PREVIEW: Record<MessageType, { label: string; icon?: iconsListType }> = {
  text: { label: '' },
  image: { label: 'INBOX_PREVIEW_IMAGE', icon: 'image' },
  audio: { label: 'INBOX_PREVIEW_AUDIO', icon: 'mic' },
  document: { label: 'INBOX_PREVIEW_DOCUMENT', icon: 'fileText' },
  sticker: { label: 'INBOX_PREVIEW_STICKER', icon: 'image' },
  location: { label: 'INBOX_PREVIEW_LOCATION', icon: 'mapPin' },
};

export const VISIBILITY_OPTIONS = [
  { value: 'PRIVATE' as const, label: 'INBOX_VISIBILITY_PRIVATE' },
  { value: 'CLINIC' as const, label: 'INBOX_VISIBILITY_CLINIC' },
];
