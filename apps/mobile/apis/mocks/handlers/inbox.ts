/** Dummy-data routes for the inbox feature. TEMPORARY — see apis/mocks/router.ts. */
import { SuccessResponse } from '@/apis/@types/general';
import { UploadFile } from '@/apis/@types/common';
import {
  ConversationAssignee,
  ConversationDetail,
  ConversationLastMessage,
  ConversationListItem,
  CreateLabelBody,
  CreateReminderBody,
  EscalateConversationBody,
  InboxCounts,
  InboxLabel,
  InboxQuickFilter,
  MessageMetadata,
  OutgoingMessageType,
  QuickReply,
  QuickReplyBody,
  SendTemplateBody,
  SetConversationLabelsBody,
  ThreadEntry,
  ThreadMessage,
  WhatsappTemplateOption,
} from '@/apis/services/inbox/types';
import { MockRoute, mockError } from '../router';
import { MEMBERS, SeedMember } from '../seed';
import { mockUser } from '../session';
import {
  matchesSearch,
  newId,
  ok,
  paginate,
  placeholderFile,
  placeholderImage,
  readBody,
} from '../utils';
import { CONVERSATIONS, LABELS, MockConversation, QUICK_REPLIES, TEMPLATES } from '../data/inbox';

// ---- helpers ------------------------------------------------------------------

const getConversation = (id: string) => {
  const conversation = CONVERSATIONS.find((c) => c.id === id);
  if (!conversation) throw mockError(404, 'المحادثة غير موجودة');
  return conversation;
};

const lastMessageOf = (c: MockConversation): ThreadMessage | null => {
  for (let i = c.entries.length - 1; i >= 0; i--) {
    const entry = c.entries[i];
    if (entry.entryType === 'MESSAGE') return entry;
  }
  return null;
};

const toAssignee = (member: SeedMember | null): ConversationAssignee | null =>
  member ? { id: member.profileId, memberId: member.id, fullName: member.fullName } : null;

const openEscalations = (c: MockConversation) => c.escalations.filter((e) => !e.resolvedAt);
const openReminders = (c: MockConversation) => c.reminders.filter((r) => !r.doneAt);
const needsReply = (c: MockConversation) => lastMessageOf(c)?.senderType === 'USER';
const isMine = (c: MockConversation) => c.assignee?.profileId === mockUser().id;

const toListItem = (c: MockConversation): ConversationListItem => {
  const last = lastMessageOf(c);
  const lastMessage: ConversationLastMessage | null = last
    ? {
        content: last.content,
        senderType: last.senderType,
        senderName: last.senderName,
        type: last.metadata?.type ?? 'text',
        createdAt: last.createdAt,
      }
    : null;
  return {
    id: c.id,
    userId: c.userId,
    userName: c.userName,
    whatsappPhone: c.whatsappPhone,
    whatsappName: c.whatsappName,
    channel: c.channel,
    kind: 'CUSTOMER',
    assignedToId: c.assignee?.profileId ?? null,
    assignedTo: toAssignee(c.assignee),
    updatedAt: c.entries.at(-1)?.createdAt ?? new Date().toISOString(),
    lastMessage,
    unreadCount: c.unreadCount,
    isPinned: c.isPinned,
    labels: LABELS.filter((l) => c.labelIds.includes(l.id)),
    hasUnresolvedEscalation: openEscalations(c).length > 0,
    needsReply: needsReply(c),
    patientId: c.patientId,
  };
};

const toDetail = (c: MockConversation): ConversationDetail => {
  const sessions = [...c.sessions].reverse();
  return {
    ...toListItem(c),
    currentSession: sessions[0] ?? null,
    sessions,
    escalations: openEscalations(c),
    reminders: openReminders(c),
    windowExpired: c.windowExpired,
    senderNumbers: c.senderNumbers,
  };
};

/** Quick-filter predicates (the counts endpoint uses the same ones). */
const FILTERS: Record<InboxQuickFilter, (c: MockConversation) => boolean> = {
  ALL: () => true,
  NEEDS_REPLY: needsReply,
  UNREAD: (c) => c.unreadCount > 0,
  ASSIGNED_TO_ME: isMine,
  PINNED: (c) => c.isPinned,
  REMINDERS: (c) => openReminders(c).length > 0,
  ESCALATED: (c) => openEscalations(c).length > 0,
};

const findMessage = (c: MockConversation, id: string) => {
  const message = c.entries.find(
    (e): e is ThreadMessage => e.entryType === 'MESSAGE' && e.id === id
  );
  if (!message) throw mockError(404, 'الرسالة غير موجودة');
  return message;
};

const memberById = (id: string | null | undefined) => {
  if (!id) return null;
  const member = MEMBERS.find((m) => m.id === id);
  if (!member) throw mockError(404, 'العضو غير موجود');
  return member;
};

const appendMessage = (
  c: MockConversation,
  message: Omit<ThreadMessage, 'entryType' | 'id' | 'sessionId' | 'createdAt' | 'notes' | 'isRead'>
) => {
  c.entries.push({
    entryType: 'MESSAGE',
    id: newId(`${c.id}-m`),
    sessionId: c.sessions.at(-1)?.id ?? null,
    createdAt: new Date().toISOString(),
    notes: [],
    isRead: true,
    ...message,
  });
  c.unreadCount = 0;
};

const getQuickReply = (id: string) => {
  const reply = QUICK_REPLIES.find((q) => q.id === id);
  if (!reply) throw mockError(404, 'الرد السريع غير موجود');
  return reply;
};

const MIME_BY_TYPE: Record<OutgoingMessageType, string | null> = {
  text: null,
  image: 'image/jpeg',
  audio: 'audio/m4a',
  document: 'application/pdf',
};

interface SendFields {
  type: OutgoingMessageType;
  content: string;
  replyToId: string;
  senderNumberId: string;
  durationSec: string | number;
  quickReplyId: string;
  file: UploadFile;
}

// ---- routes -------------------------------------------------------------------

const routes: MockRoute[] = [
  // Conversations
  {
    method: 'GET',
    path: '/inbox/conversations',
    handler: ({ query }) => {
      const filter = FILTERS[(query.filter ?? 'ALL') as InboxQuickFilter] ?? FILTERS.ALL;
      const items = CONVERSATIONS.filter(
        (c) =>
          filter(c) &&
          (!query.channel || c.channel === query.channel) &&
          (!query.labelId || c.labelIds.includes(query.labelId)) &&
          matchesSearch(
            query.search,
            c.whatsappName,
            c.userName,
            c.whatsappPhone,
            lastMessageOf(c)?.content
          )
      )
        .map(toListItem)
        .sort(
          (a, b) =>
            Number(b.isPinned) - Number(a.isPinned) || b.updatedAt.localeCompare(a.updatedAt)
        );
      return paginate(items, query);
    },
  },
  {
    method: 'GET',
    path: '/inbox/counts',
    handler: (): InboxCounts => ({
      needsReply: CONVERSATIONS.filter(FILTERS.NEEDS_REPLY).length,
      unread: CONVERSATIONS.filter(FILTERS.UNREAD).length,
      assignedToMe: CONVERSATIONS.filter(FILTERS.ASSIGNED_TO_ME).length,
      reminders: CONVERSATIONS.filter(FILTERS.REMINDERS).length,
      escalated: CONVERSATIONS.filter(FILTERS.ESCALATED).length,
    }),
  },
  {
    method: 'GET',
    path: '/inbox/conversations/:id',
    handler: ({ params }): ConversationDetail => toDetail(getConversation(params.id)),
  },
  {
    method: 'GET',
    path: '/inbox/conversations/:id/messages',
    // Newest first; next pages are older.
    handler: ({ params, query }) => {
      const entries: ThreadEntry[] = [...getConversation(params.id).entries].reverse();
      return paginate(entries, query);
    },
  },
  {
    method: 'POST',
    path: '/inbox/conversations/:id/read',
    handler: ({ params }): SuccessResponse => {
      const c = getConversation(params.id);
      c.unreadCount = 0;
      c.entries.forEach((e) => {
        if (e.entryType === 'MESSAGE') e.isRead = true;
      });
      return ok;
    },
  },

  // Sending
  {
    method: 'POST',
    path: '/inbox/conversations/:id/messages',
    handler: ({ params, body }): SuccessResponse => {
      const c = getConversation(params.id);
      const input = readBody<SendFields>(body);
      const quickReply = input.quickReplyId ? getQuickReply(input.quickReplyId) : null;
      if (quickReply) quickReply.usageCount++;

      let type: OutgoingMessageType = input.type ?? 'text';
      let mediaUrl: string | null = input.file?.uri ?? null;
      if (!input.file && quickReply?.mediaUrl) {
        type = 'image';
        mediaUrl = quickReply.mediaUrl;
      }
      if (type !== 'text' && !mediaUrl) {
        mediaUrl = type === 'image' ? placeholderImage(newId('sent')) : placeholderFile('file.pdf');
      }
      const content = input.content ?? '';
      const metadata: MessageMetadata | null =
        type === 'text'
          ? null
          : {
              type,
              mediaUrl,
              mimeType: input.file?.type ?? MIME_BY_TYPE[type],
              fileName: type === 'document' ? (input.file?.name ?? 'ملف.pdf') : null,
              durationSec: input.durationSec ? Number(input.durationSec) : null,
              caption: content || null,
            };
      const quoted = input.replyToId ? findMessage(c, input.replyToId) : null;
      const sender =
        c.senderNumbers.find((n) => n.id === input.senderNumberId) ??
        c.senderNumbers.find((n) => n.isDefault);

      appendMessage(c, {
        senderType: 'ADMIN',
        senderName: mockUser().fullName,
        content,
        metadata,
        deliveryStatus: 'SENT',
        replyTo: quoted
          ? { id: quoted.id, content: quoted.content, senderType: quoted.senderType }
          : null,
        fromNumber: c.senderNumbers.length > 1 ? (sender?.phone ?? null) : null,
        toNumber: null,
      });
      return ok;
    },
  },
  {
    method: 'GET',
    path: '/inbox/conversations/:id/templates',
    handler: ({ params }): WhatsappTemplateOption[] => {
      getConversation(params.id);
      return TEMPLATES;
    },
  },
  {
    method: 'POST',
    path: '/inbox/conversations/:id/templates/send',
    handler: ({ params, body }): SuccessResponse => {
      const c = getConversation(params.id);
      const input = readBody<Omit<SendTemplateBody, 'conversationId'>>(body);
      const template = TEMPLATES.find((t) => t.id === input.templateId);
      if (!template) throw mockError(404, 'القالب غير موجود');
      const variables = input.variables ?? [];
      const content = template.body.replace(
        /\{\{(\d+)\}\}/g,
        (match, n: string) => variables[Number(n) - 1] || match
      );
      const sender = c.senderNumbers.find((n) => n.id === input.senderNumberId);
      appendMessage(c, {
        senderType: 'ADMIN',
        senderName: mockUser().fullName,
        content,
        metadata: null,
        deliveryStatus: 'SENT',
        replyTo: null,
        fromNumber: sender?.phone ?? null,
        toNumber: null,
      });
      return ok;
    },
  },

  // Notes
  {
    method: 'POST',
    path: '/inbox/conversations/:id/notes',
    handler: ({ params, body }): SuccessResponse => {
      const c = getConversation(params.id);
      const { content = '' } = readBody<{ content: string }>(body);
      c.entries.push({
        entryType: 'NOTE',
        id: newId(`${c.id}-n`),
        authorName: mockUser().fullName,
        content,
        createdAt: new Date().toISOString(),
      });
      return ok;
    },
  },
  {
    method: 'POST',
    path: '/inbox/conversations/:id/messages/:messageId/notes',
    handler: ({ params, body }): SuccessResponse => {
      const message = findMessage(getConversation(params.id), params.messageId);
      const input = readBody<{ content: string; visibility: 'PRIVATE' | 'CLINIC' }>(body);
      message.notes.push({
        id: newId('mnote'),
        authorName: mockUser().fullName,
        content: input.content ?? '',
        visibility: input.visibility ?? 'PRIVATE',
        createdAt: new Date().toISOString(),
      });
      return ok;
    },
  },

  // Conversation settings
  {
    method: 'PATCH',
    path: '/inbox/conversations/:id/sessions/:sessionId/ai',
    handler: ({ params, body }): SuccessResponse => {
      const session = getConversation(params.id).sessions.find((s) => s.id === params.sessionId);
      if (!session) throw mockError(404, 'الجلسة غير موجودة');
      session.aiEnabled = !!readBody<{ aiEnabled: boolean }>(body).aiEnabled;
      return ok;
    },
  },
  {
    method: 'POST',
    path: '/inbox/conversations/:id/pin',
    handler: ({ params }): SuccessResponse => {
      getConversation(params.id).isPinned = true;
      return ok;
    },
  },
  {
    method: 'DELETE',
    path: '/inbox/conversations/:id/pin',
    handler: ({ params }): SuccessResponse => {
      getConversation(params.id).isPinned = false;
      return ok;
    },
  },
  {
    method: 'PUT',
    path: '/inbox/conversations/:id/assignee',
    handler: ({ params, body }): SuccessResponse => {
      const c = getConversation(params.id);
      c.assignee = memberById(readBody<{ memberId: string | null }>(body).memberId);
      return ok;
    },
  },
  {
    method: 'PUT',
    path: '/inbox/conversations/:id/assignee/me',
    handler: ({ params }): SuccessResponse => {
      const c = getConversation(params.id);
      c.assignee = MEMBERS.find((m) => m.profileId === mockUser().id) ?? MEMBERS[0];
      return ok;
    },
  },
  {
    method: 'POST',
    path: '/inbox/conversations/:id/escalations',
    handler: ({ params, body }): SuccessResponse => {
      const c = getConversation(params.id);
      const input = readBody<Omit<EscalateConversationBody, 'conversationId'>>(body);
      const member = memberById(input.memberId);
      c.escalations.push({
        id: newId('esc'),
        reason: input.note || (member ? `تم التصعيد إلى ${member.fullName}` : null),
        createdAt: new Date().toISOString(),
        resolvedAt: null,
      });
      return ok;
    },
  },
  {
    method: 'POST',
    path: '/inbox/conversations/:id/escalations/:escalationId/resolve',
    handler: ({ params }): SuccessResponse => {
      const escalation = getConversation(params.id).escalations.find(
        (e) => e.id === params.escalationId
      );
      if (!escalation) throw mockError(404, 'التصعيد غير موجود');
      escalation.resolvedAt = new Date().toISOString();
      return ok;
    },
  },
  {
    method: 'POST',
    path: '/inbox/conversations/:id/reminders',
    handler: ({ params, body }): SuccessResponse => {
      const c = getConversation(params.id);
      const input = readBody<Omit<CreateReminderBody, 'conversationId'>>(body);
      c.reminders.push({
        id: newId('rem'),
        dueAt: input.dueAt ?? new Date().toISOString(),
        note: input.note || null,
        visibility: input.visibility ?? 'PRIVATE',
        doneAt: null,
      });
      return ok;
    },
  },
  {
    method: 'POST',
    path: '/inbox/conversations/:id/reminders/:reminderId/done',
    handler: ({ params }): SuccessResponse => {
      const reminder = getConversation(params.id).reminders.find((r) => r.id === params.reminderId);
      if (!reminder) throw mockError(404, 'التذكير غير موجود');
      reminder.doneAt = new Date().toISOString();
      return ok;
    },
  },
  {
    method: 'PUT',
    path: '/inbox/conversations/:id/labels',
    handler: ({ params, body }): SuccessResponse => {
      const c = getConversation(params.id);
      const { labelIds = [] } = readBody<Omit<SetConversationLabelsBody, 'conversationId'>>(body);
      c.labelIds = labelIds.filter((id) => LABELS.some((l) => l.id === id));
      return ok;
    },
  },

  // Labels
  {
    method: 'GET',
    path: '/inbox/labels',
    handler: (): InboxLabel[] => LABELS,
  },
  {
    method: 'POST',
    path: '/inbox/labels',
    handler: ({ body }): InboxLabel => {
      const input = readBody<CreateLabelBody>(body);
      const label: InboxLabel = {
        id: newId('lbl'),
        name: input.name ?? '',
        color: input.color ?? 'gray',
      };
      LABELS.push(label);
      return label;
    },
  },
  {
    method: 'DELETE',
    path: '/inbox/labels/:id',
    handler: ({ params }): SuccessResponse => {
      const index = LABELS.findIndex((l) => l.id === params.id);
      if (index < 0) throw mockError(404, 'التصنيف غير موجود');
      LABELS.splice(index, 1);
      CONVERSATIONS.forEach((c) => {
        c.labelIds = c.labelIds.filter((id) => id !== params.id);
      });
      return ok;
    },
  },

  // Quick replies
  {
    method: 'GET',
    path: '/inbox/quick-replies',
    handler: ({ query }): QuickReply[] =>
      QUICK_REPLIES.filter((q) => matchesSearch(query.search, q.title, q.content, q.category)).sort(
        (a, b) => b.usageCount - a.usageCount
      ),
  },
  {
    method: 'GET',
    path: '/inbox/quick-replies/:id',
    handler: ({ params }): QuickReply => getQuickReply(params.id),
  },
  {
    method: 'POST',
    path: '/inbox/quick-replies',
    handler: ({ body }): QuickReply => {
      const input = readBody<QuickReplyBody>(body);
      const reply: QuickReply = {
        id: newId('qr'),
        title: input.title ?? '',
        content: input.content ?? '',
        category: input.category || null,
        mediaUrl: input.image?.uri ?? null,
        usageCount: 0,
      };
      QUICK_REPLIES.unshift(reply);
      return reply;
    },
  },
  {
    method: 'PATCH',
    path: '/inbox/quick-replies/:id',
    handler: ({ params, body }): QuickReply => {
      const reply = getQuickReply(params.id);
      // FormData text fields arrive as strings ("true").
      const input = readBody<Omit<QuickReplyBody, 'removeImage'> & { removeImage: string }>(body);
      reply.title = input.title ?? reply.title;
      reply.content = input.content ?? reply.content;
      if (input.category !== undefined) reply.category = input.category || null;
      if (input.removeImage === 'true') reply.mediaUrl = null;
      if (input.image?.uri) reply.mediaUrl = input.image.uri;
      return reply;
    },
  },
  {
    method: 'DELETE',
    path: '/inbox/quick-replies/:id',
    handler: ({ params }): SuccessResponse => {
      const index = QUICK_REPLIES.findIndex((q) => q.id === params.id);
      if (index < 0) throw mockError(404, 'الرد السريع غير موجود');
      QUICK_REPLIES.splice(index, 1);
      return ok;
    },
  },
];

export default routes;
