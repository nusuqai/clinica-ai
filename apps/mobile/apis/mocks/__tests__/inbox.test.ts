import routes from '../handlers/inbox';
import { createRouter } from '../router';
import { setMockUser } from '../session';
import { USERS } from '../seed';
import type {
  ConversationDetail,
  ConversationListItem,
  InboxCounts,
  InboxLabel,
  QuickReply,
  ThreadEntry,
  ThreadMessage,
  WhatsappTemplateOption,
} from '@/apis/services/inbox/types';
import type { PaginatedResponse } from '@/apis/@types/general';

const resolve = createRouter(routes);
const call = async <T = unknown>(
  method: string,
  url: string,
  extra: { params?: object; body?: unknown } = {}
): Promise<T> => {
  const { route, request } = resolve({ url, method, ...extra });
  if (!route) throw new Error(`no route ${method} ${url}`);
  return route.handler(request) as T;
};

const list = (params: object = {}) =>
  call<PaginatedResponse<ConversationListItem>>('GET', '/inbox/conversations', {
    params: { page_size: 100, ...params },
  });
const thread = (id: string, params: object = {}) =>
  call<PaginatedResponse<ThreadEntry>>('GET', `/inbox/conversations/${id}/messages`, {
    params,
  });
const detail = (id: string) => call<ConversationDetail>('GET', `/inbox/conversations/${id}`);

beforeAll(() => setMockUser(USERS.admin));

describe('inbox mocks: conversations', () => {
  it('lists 25+ conversations, pinned first, with conv-1 and conv-3 as on the home screen', async () => {
    const page = await list();
    expect(page.count).toBeGreaterThanOrEqual(25);
    expect(page.results[0].isPinned).toBe(true);
    const conv1 = page.results.find((c) => c.id === 'conv-1')!;
    expect(conv1.whatsappName).toBe('نورهان إبراهيم');
    expect(conv1.patientId).toBe('pt-4');
    expect(conv1.lastMessage?.content).toBe('هل يوجد موعد متاح بكرة؟');
    expect(conv1.unreadCount).toBeGreaterThan(0);
    const conv3 = page.results.find((c) => c.id === 'conv-3')!;
    expect(conv3.lastMessage?.content).toBe('تمام، شكراً جزيلاً');
    expect(page.results.some((c) => c.channel === 'WEB')).toBe(true);
    expect(page.results.some((c) => !c.patientId && c.whatsappName)).toBe(true);
    expect(page.results.some((c) => c.assignedTo?.memberId && c.assignedTo.id)).toBe(true);
  });

  it('paginates with the default page size', async () => {
    const page = await call<PaginatedResponse<ConversationListItem>>(
      'GET',
      '/inbox/conversations',
      { params: { page: 1 } }
    );
    expect(page.results.length).toBe(20);
    expect(page.next).not.toBeNull();
  });

  it('counts agree with the quick filters', async () => {
    const counts = await call<InboxCounts>('GET', '/inbox/counts');
    const pairs: [keyof InboxCounts, string][] = [
      ['needsReply', 'NEEDS_REPLY'],
      ['unread', 'UNREAD'],
      ['assignedToMe', 'ASSIGNED_TO_ME'],
      ['reminders', 'REMINDERS'],
      ['escalated', 'ESCALATED'],
    ];
    for (const [key, filter] of pairs) {
      expect(counts[key]).toBeGreaterThan(0);
      expect((await list({ filter })).count).toBe(counts[key]);
    }
    expect((await list({ filter: 'PINNED' })).count).toBeGreaterThan(0);
  });

  it('filters by channel, label and search', async () => {
    const web = await list({ channel: 'WEB' });
    expect(web.results.every((c) => c.channel === 'WEB')).toBe(true);
    const labelled = await list({ labelId: 'lbl-6' });
    expect(labelled.results.every((c) => c.labels.some((l) => l.id === 'lbl-6'))).toBe(true);
    expect((await list({ search: 'نورهان' })).results[0].id).toBe('conv-1');
  });

  it('returns conversation detail with sessions, numbers and the expired window', async () => {
    const conv1 = await detail('conv-1');
    expect(conv1.sessions.length).toBe(2);
    expect(conv1.currentSession?.id).toBe(conv1.sessions[0].id);
    expect(conv1.senderNumbers.length).toBe(2);
    expect(conv1.reminders.length).toBeGreaterThan(0);
    expect((await detail('conv-2')).windowExpired).toBe(true);
    expect((await detail('conv-4')).escalations.length).toBe(1);
    await expect(detail('missing')).rejects.toBeTruthy();
  });
});

describe('inbox mocks: thread', () => {
  it('returns long threads newest first with every message type', async () => {
    const first = await thread('conv-1');
    expect(first.count).toBeGreaterThanOrEqual(30);
    const all = (await thread('conv-1', { page_size: 200 })).results;
    expect(all[0].createdAt >= all[1].createdAt).toBe(true);
    const messages = all.filter((e): e is ThreadMessage => e.entryType === 'MESSAGE');
    expect(all.some((e) => e.entryType === 'NOTE')).toBe(true);
    expect(messages.some((m) => m.deliveryStatus === 'FAILED')).toBe(true);
    expect(messages.some((m) => m.replyTo)).toBe(true);
    expect(messages.some((m) => m.notes.length > 0)).toBe(true);
    expect(messages.some((m) => m.metadata?.reaction)).toBe(true);
    expect(messages.some((m) => m.fromNumber || m.toNumber)).toBe(true);
    const senders = new Set(messages.map((m) => m.senderType));
    expect([...senders].sort()).toEqual(['ADMIN', 'AGENT', 'USER']);

    const types = new Set<string>();
    for (const id of ['conv-1', 'conv-2', 'conv-3', 'conv-4']) {
      const entries = (await thread(id, { page_size: 200 })).results;
      expect(entries.length).toBeGreaterThanOrEqual(30);
      entries.forEach((e) => e.entryType === 'MESSAGE' && types.add(e.metadata?.type ?? 'text'));
    }
    expect([...types].sort()).toEqual(
      ['audio', 'document', 'image', 'location', 'sticker', 'text'].sort()
    );
  });

  it('marks a conversation read', async () => {
    await call('POST', '/inbox/conversations/conv-5/read');
    expect((await detail('conv-5')).unreadCount).toBe(0);
  });

  it('appends sent messages, templates and notes', async () => {
    const before = (await thread('conv-1')).count;
    const replyTo = (await thread('conv-1')).results.find((e) => e.entryType === 'MESSAGE')!;
    await call('POST', '/inbox/conversations/conv-1/messages', {
      body: {
        type: 'text',
        content: 'أيوه متاح الساعة 11',
        replyToId: replyTo.id,
        senderNumberId: 'wa-2',
      },
    });
    const latest = (await thread('conv-1')).results[0] as ThreadMessage;
    expect(latest.content).toBe('أيوه متاح الساعة 11');
    expect(latest.replyTo?.id).toBe(replyTo.id);
    expect(latest.fromNumber).toBe('+201112345678');
    expect((await detail('conv-1')).needsReply).toBe(false);

    await call('POST', '/inbox/conversations/conv-1/messages', {
      body: { type: 'text', content: 'العرض', quickReplyId: 'qr-4' },
    });
    expect(((await thread('conv-1')).results[0] as ThreadMessage).metadata?.type).toBe('image');

    await call('POST', '/inbox/conversations/conv-1/notes', { body: { content: 'ملاحظة' } });
    expect((await thread('conv-1')).results[0].entryType).toBe('NOTE');

    const msg = (await thread('conv-1')).results[1];
    await call('POST', `/inbox/conversations/conv-1/messages/${msg.id}/notes`, {
      body: { content: 'ملاحظة على الرسالة', visibility: 'CLINIC' },
    });
    expect(((await thread('conv-1')).results[1] as ThreadMessage).notes.length).toBe(1);

    const templates = await call<WhatsappTemplateOption[]>(
      'GET',
      '/inbox/conversations/conv-2/templates'
    );
    expect(templates.length).toBeGreaterThanOrEqual(3);
    await call('POST', '/inbox/conversations/conv-2/templates/send', {
      body: { templateId: 'tpl-2', variables: ['أحمد'] },
    });
    expect(((await thread('conv-2')).results[0] as ThreadMessage).content).toContain('أحمد');
    expect((await thread('conv-1')).count).toBe(before + 3);
  });
});

describe('inbox mocks: conversation actions', () => {
  it('toggles AI, pin, assignee, escalation, reminders and labels', async () => {
    const conv = await detail('conv-6');
    await call('PATCH', `/inbox/conversations/conv-6/sessions/${conv.currentSession!.id}/ai`, {
      body: { aiEnabled: false },
    });
    expect((await detail('conv-6')).currentSession?.aiEnabled).toBe(false);

    await call('POST', '/inbox/conversations/conv-6/pin');
    expect((await detail('conv-6')).isPinned).toBe(true);
    await call('DELETE', '/inbox/conversations/conv-6/pin');
    expect((await detail('conv-6')).isPinned).toBe(false);

    await call('PUT', '/inbox/conversations/conv-6/assignee', { body: { memberId: 'mem-3' } });
    expect((await detail('conv-6')).assignedTo?.memberId).toBe('mem-3');
    await call('PUT', '/inbox/conversations/conv-6/assignee/me');
    expect((await detail('conv-6')).assignedTo?.id).toBe(USERS.admin.id);
    await call('PUT', '/inbox/conversations/conv-6/assignee', { body: { memberId: null } });
    expect((await detail('conv-6')).assignedTo).toBeNull();

    await call('POST', '/inbox/conversations/conv-6/escalations', {
      body: { memberId: 'mem-1', note: 'محتاج رد المدير' },
    });
    const escalation = (await detail('conv-6')).escalations[0];
    expect(escalation.reason).toBe('محتاج رد المدير');
    await call('POST', `/inbox/conversations/conv-6/escalations/${escalation.id}/resolve`);
    expect((await detail('conv-6')).hasUnresolvedEscalation).toBe(false);

    await call('POST', '/inbox/conversations/conv-6/reminders', {
      body: { dueAt: new Date().toISOString(), note: 'كلمها', visibility: 'PRIVATE' },
    });
    const reminder = (await detail('conv-6')).reminders[0];
    await call('POST', `/inbox/conversations/conv-6/reminders/${reminder.id}/done`);
    expect((await detail('conv-6')).reminders).toHaveLength(0);

    await call('PUT', '/inbox/conversations/conv-6/labels', { body: { labelIds: ['lbl-1'] } });
    expect((await detail('conv-6')).labels.map((l) => l.id)).toEqual(['lbl-1']);
  });
});

describe('inbox mocks: labels and quick replies', () => {
  it('lists, creates and deletes labels', async () => {
    const labels = await call<InboxLabel[]>('GET', '/inbox/labels');
    expect(labels.length).toBeGreaterThanOrEqual(6);
    expect(new Set(labels.map((l) => l.color)).size).toBe(labels.length);
    const created = await call<InboxLabel>('POST', '/inbox/labels', {
      body: { name: 'جديد', color: 'cyan' },
    });
    await call('DELETE', `/inbox/labels/${created.id}`);
    expect((await call<InboxLabel[]>('GET', '/inbox/labels')).length).toBe(labels.length);
  });

  it('handles quick replies', async () => {
    const all = await call<QuickReply[]>('GET', '/inbox/quick-replies');
    expect(all.length).toBeGreaterThanOrEqual(10);
    expect(all.some((q) => q.mediaUrl)).toBe(true);
    const found = await call<QuickReply[]>('GET', '/inbox/quick-replies', {
      params: { search: 'ليزر' },
    });
    expect(found.length).toBeGreaterThan(0);
    expect((await call<QuickReply>('GET', '/inbox/quick-replies/qr-1')).id).toBe('qr-1');

    const form = new FormData();
    form.append('title', 'رد جديد');
    form.append('content', 'نص الرد');
    const created = await call<QuickReply>('POST', '/inbox/quick-replies', { body: form });
    expect(created.title).toBe('رد جديد');

    const edit = new FormData();
    edit.append('title', 'رد معدل');
    edit.append('content', 'نص معدل');
    edit.append('removeImage', 'true');
    const updated = await call<QuickReply>('PATCH', `/inbox/quick-replies/${created.id}`, {
      body: edit,
    });
    expect(updated.title).toBe('رد معدل');
    await call('DELETE', `/inbox/quick-replies/${created.id}`);
    expect((await call<QuickReply[]>('GET', '/inbox/quick-replies')).length).toBe(all.length);
  });
});
