/** Dummy-data routes for the assistant feature. TEMPORARY — see apis/mocks/router.ts. */
import { SuccessResponse } from '@/apis/@types/general';
import {
  EventRecipients,
  RoutableStaffEvent,
  StaffAssistantMember,
  StaffAssistantOverview,
  StaffAssistantSettings,
  UpdateStaffAssistantSettingsBody,
} from '@/apis/services/assistant/types';
import { MockRoute, mockError } from '../router';
import { MEMBERS } from '../seed';
import { ok, readBody } from '../utils';

const settings: StaffAssistantSettings = {
  enabled: true,
  batchMinutes: 5,
  alertTemplateName: 'staff_alert_v2',
  alertTemplateLanguage: 'ar',
  alertVariableMap: [
    { variable: '1', source: 'MEMBER_NAME' },
    { variable: '2', source: 'EVENT_TITLE' },
    { variable: '3', source: 'EVENT_DETAILS' },
    { variable: '4', source: 'LINK' },
  ],
};

/** Members linked to WhatsApp: their phone is shown. */
const LINKED = new Set(['mem-1', 'mem-2', 'mem-5']);
const DISABLED = new Set(['mem-4']);

const members: StaffAssistantMember[] = MEMBERS.map((m) => ({
  memberId: m.id,
  fullName: m.fullName,
  assistantEnabled: !DISABLED.has(m.id),
  whatsappLinked: LINKED.has(m.id),
  whatsappPhone: LINKED.has(m.id) ? m.phone : null,
}));

const eventRecipients: EventRecipients[] = [
  { event: 'AI_ESCALATION', memberIds: ['mem-1', 'mem-2'] },
  { event: 'NEW_BOOKING', memberIds: ['mem-2', 'mem-3'] },
  { event: 'PATIENT_CANCELLED', memberIds: ['mem-2'] },
  { event: 'UNITS_LOW', memberIds: [] },
  { event: 'UNITS_OUT', memberIds: ['mem-1'] },
  { event: 'OPERATION_REQUEST', memberIds: ['mem-4', 'mem-1'] },
  { event: 'DAILY_REPORT', memberIds: [] },
];

const getMember = (id: string) => {
  const member = members.find((m) => m.memberId === id);
  if (!member) throw mockError(404, 'العضو غير موجود');
  return member;
};

const routes: MockRoute[] = [
  {
    method: 'GET',
    path: '/staff-assistant',
    handler: (): StaffAssistantOverview => ({ settings, members, eventRecipients }),
  },
  {
    method: 'PATCH',
    path: '/staff-assistant/settings',
    handler: ({ body }): StaffAssistantSettings => {
      const data = readBody<UpdateStaffAssistantSettingsBody>(body);
      Object.assign(settings, data);
      return settings;
    },
  },
  {
    method: 'PATCH',
    path: '/staff-assistant/members/:memberId',
    handler: ({ params, body }): SuccessResponse => {
      const member = getMember(params.memberId);
      const { assistantEnabled } = readBody<{ assistantEnabled: boolean }>(body);
      member.assistantEnabled = assistantEnabled ?? member.assistantEnabled;
      return ok;
    },
  },
  {
    method: 'DELETE',
    path: '/staff-assistant/members/:memberId/whatsapp',
    handler: ({ params }): SuccessResponse => {
      const member = getMember(params.memberId);
      member.whatsappLinked = false;
      member.whatsappPhone = null;
      return ok;
    },
  },
  {
    method: 'PUT',
    path: '/staff-assistant/events/:event',
    handler: ({ params, body }): SuccessResponse => {
      const { memberIds = [] } = readBody<{ memberIds: string[] }>(body);
      const event = params.event as RoutableStaffEvent;
      const row = eventRecipients.find((r) => r.event === event);
      if (row) row.memberIds = memberIds;
      else eventRecipients.push({ event, memberIds });
      return ok;
    },
  },
];

export default routes;
