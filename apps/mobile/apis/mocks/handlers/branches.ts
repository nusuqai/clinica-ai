/** Dummy-data routes for the branches feature. TEMPORARY — see apis/mocks/router.ts. */
import { SuccessResponse } from '@/apis/@types/general';
import { PhoneEntry } from '@/apis/@types/common';
import { Branch, BranchBody, BranchHour } from '@/apis/services/branches/types';
import { MockRoute, mockError } from '../router';
import { BRANCHES, DOCTORS } from '../seed';
import { newId, ok, readBody } from '../utils';

const open = (dayOfWeek: BranchHour['dayOfWeek'], openTime: string, closeTime: string) => ({
  dayOfWeek,
  isClosed: false,
  openTime,
  closeTime,
});
const closed = (dayOfWeek: BranchHour['dayOfWeek']): BranchHour => ({
  dayOfWeek,
  isClosed: true,
  openTime: null,
  closeTime: null,
});

const EXTRAS: Record<
  string,
  Omit<Branch, 'id' | 'name' | 'isMain' | 'isActive' | 'address' | 'doctorCount'>
> = {
  'br-1': {
    mapsUrl: 'https://maps.google.com/?q=30.0626,31.3301',
    nearestLandmark: 'بجوار سيتي ستارز',
    directions: 'الدور الثالث، فوق صيدلية العزبي، يوجد مصعد.',
    hasParking: true,
    parkingInfo: 'جراج العمارة مجاني لمدة ساعتين',
    phones: [
      { id: 'ph-1', type: 'MOBILE', number: '+201001234567', label: 'الحجز', isPrimary: true },
      { id: 'ph-2', type: 'WHATSAPP', number: '+201001234567', label: 'واتساب', isPrimary: false },
      { id: 'ph-3', type: 'LANDLINE', number: '0224015566', label: 'الاستقبال', isPrimary: false },
    ],
    hours: [
      open('SAT', '10:00', '22:00'),
      open('SUN', '10:00', '22:00'),
      open('MON', '10:00', '22:00'),
      open('TUE', '10:00', '22:00'),
      open('WED', '10:00', '22:00'),
      open('THU', '12:00', '20:00'),
      closed('FRI'),
    ],
  },
  'br-2': {
    mapsUrl: 'https://maps.google.com/?q=29.9602,31.2569',
    nearestLandmark: 'أمام محطة مترو المعادي',
    directions: null,
    hasParking: false,
    parkingInfo: null,
    phones: [
      { id: 'ph-4', type: 'MOBILE', number: '+201112345678', label: null, isPrimary: true },
      { id: 'ph-5', type: 'LANDLINE', number: '0225254433', label: 'الاستقبال', isPrimary: false },
    ],
    hours: [
      open('SAT', '11:00', '21:00'),
      open('SUN', '11:00', '21:00'),
      closed('MON'),
      open('TUE', '11:00', '21:00'),
      open('WED', '11:00', '21:00'),
      closed('FRI'),
    ],
  },
  'br-3': {
    mapsUrl: null,
    nearestLandmark: null,
    directions: 'الدور الأول، العيادة رقم 112.',
    hasParking: true,
    parkingInfo: 'جراج المول',
    phones: [
      { id: 'ph-6', type: 'WHATSAPP', number: '+201223456789', label: 'واتساب', isPrimary: true },
    ],
    hours: [open('SAT', '13:00', '23:00'), open('SUN', '13:00', '23:00'), closed('FRI')],
  },
};

const STATE: Omit<Branch, 'doctorCount'>[] = BRANCHES.map((b) => ({
  id: b.id,
  name: b.name,
  isMain: b.isMain,
  isActive: b.isActive,
  address: b.address,
  ...EXTRAS[b.id],
}));

const withCount = (b: Omit<Branch, 'doctorCount'>): Branch => ({
  ...b,
  doctorCount: DOCTORS.filter((d) => d.branchIds.includes(b.id)).length,
});

const getBranch = (id: string) => {
  const branch = STATE.find((b) => b.id === id);
  if (!branch) throw mockError(404, 'الفرع غير موجود');
  return branch;
};

const normalize = (data: Partial<BranchBody>) => ({
  ...(data.name !== undefined && { name: data.name }),
  address: data.address ?? null,
  mapsUrl: data.mapsUrl ?? null,
  nearestLandmark: data.nearestLandmark ?? null,
  directions: data.directions ?? null,
  hasParking: data.hasParking ?? false,
  parkingInfo: data.parkingInfo ?? null,
  phones: (data.phones ?? []).map((p: PhoneEntry) => ({ ...p, id: p.id ?? newId('ph') })),
  hours: data.hours ?? [],
});

const routes: MockRoute[] = [
  {
    method: 'GET',
    path: '/branches',
    handler: (): Branch[] => STATE.map(withCount),
  },
  {
    method: 'GET',
    path: '/branches/:id',
    handler: ({ params }): Branch => withCount(getBranch(params.id)),
  },
  {
    method: 'POST',
    path: '/branches',
    handler: ({ body }): Branch => {
      const data = readBody<BranchBody>(body);
      const branch = {
        id: newId('br'),
        name: data.name ?? 'فرع جديد',
        isMain: false,
        isActive: true,
        ...normalize(data),
      };
      STATE.push(branch);
      return withCount(branch);
    },
  },
  {
    method: 'PUT',
    path: '/branches/:id',
    handler: ({ params, body }): Branch => {
      const branch = getBranch(params.id);
      Object.assign(branch, normalize(readBody<BranchBody>(body)));
      return withCount(branch);
    },
  },
  {
    method: 'POST',
    path: '/branches/:id/main',
    handler: ({ params }): SuccessResponse => {
      getBranch(params.id);
      STATE.forEach((b) => (b.isMain = b.id === params.id));
      return ok;
    },
  },
  {
    method: 'PATCH',
    path: '/branches/:id/active',
    handler: ({ params, body }): Branch => {
      const branch = getBranch(params.id);
      const { isActive } = readBody<{ isActive: boolean }>(body);
      if (branch.isMain && isActive === false) throw mockError(400, 'لا يمكن إيقاف الفرع الرئيسي');
      branch.isActive = isActive ?? branch.isActive;
      return withCount(branch);
    },
  },
  {
    method: 'DELETE',
    path: '/branches/:id',
    handler: ({ params }): SuccessResponse => {
      const branch = getBranch(params.id);
      if (branch.isMain) throw mockError(400, 'لا يمكن حذف الفرع الرئيسي');
      STATE.splice(STATE.indexOf(branch), 1);
      return ok;
    },
  },
];

export default routes;
