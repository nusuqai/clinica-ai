import {
  Channel,
  DateString,
  ID,
  MessageDelivery,
  NoteVisibility,
  SenderType,
  UploadFile,
} from '@/apis/@types/common';
import { PaginationParams } from '@/apis/@types/general';

/**
 * Inbox (WhatsApp + website conversations), mirroring `Conversation`, `ChatSession`,
 * `Message`, `Escalation`, `ConversationReminder`, `InternalNote`, `MessageNote`,
 * `QuickReply` and `InboxLabel` in `prisma/schema.prisma`.
 */

export type ConversationKind = 'CUSTOMER' | 'STAFF_ASSISTANT';

export type MessageType = 'text' | 'image' | 'audio' | 'document' | 'sticker' | 'location';

/** Quick filters of the conversation list. */
export type InboxQuickFilter =
  'ALL' | 'NEEDS_REPLY' | 'UNREAD' | 'ASSIGNED_TO_ME' | 'PINNED' | 'REMINDERS' | 'ESCALATED';

/** Palette keys a label can use (stored as-is in `InboxLabel.color`). */
export type LabelColor =
  | 'gray'
  | 'red'
  | 'orange'
  | 'amber'
  | 'green'
  | 'teal'
  | 'blue'
  | 'violet'
  | 'pink'
  | 'yellow'
  | 'lime'
  | 'cyan'
  | 'indigo'
  | 'purple'
  | 'rose';

/** A personal label (each member owns their own labels). */
export interface InboxLabel {
  id: ID;
  name: string;
  color: LabelColor;
}

export interface ConversationAssignee {
  /** Profile id (compare with the signed-in user's id). */
  id: ID;
  /** ClinicMember id (matches `TeamMemberOption.id`). */
  memberId: ID;
  fullName: string;
}

export interface ConversationLastMessage {
  content: string;
  senderType: SenderType;
  /** Staff member or AI agent name for outgoing messages. */
  senderName: string | null;
  type: MessageType;
  createdAt: DateString;
}

export interface ConversationListItem {
  id: ID;
  userId: ID | null;
  /** Name of the linked website user, when there is one. */
  userName: string | null;
  whatsappPhone: string | null;
  whatsappName: string | null;
  channel: Channel;
  kind: ConversationKind;
  assignedToId: ID | null;
  assignedTo: ConversationAssignee | null;
  updatedAt: DateString;
  lastMessage: ConversationLastMessage | null;
  unreadCount: number;
  /** Pinned by the signed-in member. */
  isPinned: boolean;
  /** The signed-in member's labels on this conversation. */
  labels: InboxLabel[];
  hasUnresolvedEscalation: boolean;
  /** The last message came from the patient and nobody answered yet. */
  needsReply: boolean;
  /** Linked patient file, when the contact is a known patient. */
  patientId: ID | null;
}

export interface GetConversationsParams extends PaginationParams {
  filter?: InboxQuickFilter;
  search?: string;
  channel?: Channel;
  labelId?: ID;
}

/** Counts shown on the quick filters. */
export interface InboxCounts {
  needsReply: number;
  unread: number;
  assignedToMe: number;
  reminders: number;
  escalated: number;
}

export interface ChatSession {
  id: ID;
  startedAt: DateString;
  expiresAt: DateString;
  aiEnabled: boolean;
}

export interface Escalation {
  id: ID;
  reason: string | null;
  createdAt: DateString;
  resolvedAt: DateString | null;
}

export interface ConversationReminder {
  id: ID;
  dueAt: DateString;
  note: string | null;
  visibility: NoteVisibility;
  doneAt: DateString | null;
}

/** A clinic WhatsApp number a reply can be sent from. */
export interface SenderNumber {
  /** WhatsappConfig id. */
  id: ID;
  phone: string;
  label: string | null;
  isDefault: boolean;
}

/** The thread header payload. */
export interface ConversationDetail extends ConversationListItem {
  /** Latest chat session (null before the first message). */
  currentSession: ChatSession | null;
  /** Sessions of the conversation, newest first (for "new session" dividers). */
  sessions: ChatSession[];
  /** Unresolved escalations only. */
  escalations: Escalation[];
  /** Open reminders of the signed-in member (and the clinic's shared ones). */
  reminders: ConversationReminder[];
  /** WhatsApp 24h customer-service window has closed: only templates can be sent. */
  windowExpired: boolean;
  /** Numbers the clinic can reply from (more than one shows a picker). */
  senderNumbers: SenderNumber[];
}

export interface MessageMetadata {
  type: MessageType;
  mediaUrl?: string | null;
  mimeType?: string | null;
  fileName?: string | null;
  durationSec?: number | null;
  /** Emoji reaction on this message. */
  reaction?: string | null;
  caption?: string | null;
}

export interface MessageReplyPreview {
  id: ID;
  content: string;
  senderType: SenderType;
}

/** A note a member attached to one message. */
export interface MessageNote {
  id: ID;
  authorName: string;
  content: string;
  visibility: NoteVisibility;
  createdAt: DateString;
}

export interface ThreadMessage {
  entryType: 'MESSAGE';
  id: ID;
  sessionId: ID | null;
  senderType: SenderType;
  senderName: string | null;
  content: string;
  metadata: MessageMetadata | null;
  isRead: boolean;
  createdAt: DateString;
  deliveryStatus: MessageDelivery;
  replyTo: MessageReplyPreview | null;
  notes: MessageNote[];
  /** Clinic number the message left from / arrived at (multi-number clinics). */
  fromNumber: string | null;
  toNumber: string | null;
}

/** A note in the thread, visible to the team only. */
export interface ThreadInternalNote {
  entryType: 'NOTE';
  id: ID;
  authorName: string;
  content: string;
  createdAt: DateString;
}

/** Thread entries, newest first. */
export type ThreadEntry = ThreadMessage | ThreadInternalNote;

export interface GetMessagesParams extends PaginationParams {
  conversationId: ID;
}

export type OutgoingMessageType = 'text' | 'image' | 'audio' | 'document';

export interface SendMessageBody {
  conversationId: ID;
  type: OutgoingMessageType;
  /** Text, or the caption of a media message. */
  content: string;
  replyToId?: ID;
  /** WhatsappConfig id to send from. */
  senderNumberId?: ID;
  /** Media picked on the device (sent as multipart/form-data). */
  file?: UploadFile;
  durationSec?: number;
  /** Quick reply used (to count its usage and attach its image). */
  quickReplyId?: ID;
}

export interface AddInternalNoteBody {
  conversationId: ID;
  content: string;
}

export interface AddMessageNoteBody {
  conversationId: ID;
  messageId: ID;
  content: string;
  visibility: NoteVisibility;
}

export interface SetAiEnabledBody {
  conversationId: ID;
  sessionId: ID;
  aiEnabled: boolean;
}

export interface SetPinnedBody {
  conversationId: ID;
  isPinned: boolean;
}

export interface AssignConversationBody {
  conversationId: ID;
  /** ClinicMember id; null removes the assignment. */
  memberId: ID | null;
}

export interface EscalateConversationBody {
  conversationId: ID;
  /** ClinicMember id of the teammate. */
  memberId: ID;
  note?: string;
  messageId?: ID;
}

export interface ResolveEscalationBody {
  conversationId: ID;
  escalationId: ID;
}

export interface CreateReminderBody {
  conversationId: ID;
  dueAt: DateString;
  note?: string;
  visibility: NoteVisibility;
}

export interface CompleteReminderBody {
  conversationId: ID;
  reminderId: ID;
}

export interface SetConversationLabelsBody {
  conversationId: ID;
  labelIds: ID[];
}

export interface CreateLabelBody {
  name: string;
  color: LabelColor;
}

export interface QuickReply {
  id: ID;
  title: string;
  content: string;
  category: string | null;
  mediaUrl: string | null;
  usageCount: number;
}

export interface GetQuickRepliesParams {
  search?: string;
}

export interface QuickReplyBody {
  title: string;
  content: string;
  category?: string | null;
  /** New image picked on the device. */
  image?: UploadFile;
  /** Remove the current image. */
  removeImage?: boolean;
}

/** An approved WhatsApp template that can reopen a closed conversation. */
export interface WhatsappTemplateOption {
  id: ID;
  name: string;
  language: string;
  /** Body text with {{1}}, {{2}}... placeholders. */
  body: string;
  /** Number of {{n}} variables in the body. */
  variableCount: number;
}

export interface SendTemplateBody {
  conversationId: ID;
  templateId: ID;
  variables: string[];
  senderNumberId?: ID;
}
