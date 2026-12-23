/** Dummy-data routes for the clinic feature. TEMPORARY — see apis/mocks/router.ts. */
import { ClinicInfo, UpdateClinicInfoBody } from '@/apis/services/clinic/types';
import { MockRoute } from '../router';
import { CLINIC } from '../seed';
import { newId, readBody } from '../utils';

const info: ClinicInfo = {
  name: CLINIC.name,
  description: CLINIC.description,
  phones: [
    {
      id: 'cph-1',
      type: 'WHATSAPP',
      number: `+${CLINIC.whatsappNumber}`,
      label: 'واتساب الحجز',
      isPrimary: true,
    },
    {
      id: 'cph-2',
      type: 'MOBILE',
      number: '+201112223334',
      label: 'خدمة العملاء',
      isPrimary: false,
    },
    { id: 'cph-3', type: 'LANDLINE', number: '0224015566', label: null, isPrimary: false },
  ],
  socials: [
    { platform: 'FACEBOOK', url: 'https://facebook.com/nourelhayah.clinics' },
    { platform: 'INSTAGRAM', url: 'https://instagram.com/nourelhayah.clinics' },
    { platform: 'TIKTOK', url: 'https://tiktok.com/@nourelhayah' },
    { platform: 'WEBSITE', url: 'https://nour-elhayah.clinica.app' },
  ],
};

const routes: MockRoute[] = [
  {
    method: 'GET',
    path: '/clinic',
    handler: (): ClinicInfo => info,
  },
  {
    method: 'PUT',
    path: '/clinic',
    handler: ({ body }): ClinicInfo => {
      const data = readBody<UpdateClinicInfoBody>(body);
      if (data.name !== undefined) info.name = data.name;
      if (data.description !== undefined) info.description = data.description;
      if (data.phones) info.phones = data.phones.map((p) => ({ ...p, id: p.id ?? newId('cph') }));
      if (data.socials) info.socials = data.socials;
      return info;
    },
  },
];

export default routes;
