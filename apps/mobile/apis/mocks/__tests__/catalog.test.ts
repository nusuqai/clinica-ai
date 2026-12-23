import routes from '../handlers/catalog';
import { createRouter } from '../router';
import type { Category, Offer, Package, Service } from '@/apis/services/catalog/types';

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

describe('catalog mocks', () => {
  it('categories: list, create, update, reorder, delete', async () => {
    const list = await call<Category[]>('GET', '/catalog/categories');
    expect(list.length).toBe(5);
    expect(list[0].servicesCount).toBeGreaterThan(0);
    const created = await call<Category>('POST', '/catalog/categories', {
      body: { name: 'الأشعة' },
    });
    expect(created.id).toBeTruthy();
    const updated = await call<Category>('PATCH', `/catalog/categories/${created.id}`, {
      body: { name: 'الأشعة والتحاليل', isActive: false },
    });
    expect(updated.isActive).toBe(false);
    await call('PUT', '/catalog/categories/order', {
      body: { ids: [created.id, ...list.map((c) => c.id)] },
    });
    expect((await call<Category[]>('GET', '/catalog/categories'))[0].id).toBe(created.id);
    expect(await call('DELETE', `/catalog/categories/${created.id}`)).toEqual({ success: true });
  });

  it('services: list covers every pricing type, search, crud', async () => {
    const list = await call<Service[]>('GET', '/catalog/services');
    expect(list.length).toBeGreaterThanOrEqual(15);
    const types = new Set(list.map((s) => s.pricingType));
    ['FIXED', 'PER_UNIT', 'STARTING_FROM', 'TIERED', 'AFTER_SERVICE', 'FREE'].forEach((t) =>
      expect(types.has(t as Service['pricingType'])).toBe(true)
    );
    expect(list.find((s) => s.id === 'svc-13')?.isActive).toBe(false);
    expect(list.some((s) => !s.bookable)).toBe(true);
    const searched = await call<Service[]>('GET', '/catalog/services', {
      params: { search: 'ليزر' },
    });
    expect(searched.length).toBeGreaterThan(0);
    expect(searched.length).toBeLessThan(list.length);
    const svc5 = await call<Service>('GET', '/catalog/services/svc-5');
    expect(svc5.operationChecklist.length).toBeGreaterThan(0);

    const created = await call<Service>('POST', '/catalog/services', {
      body: {
        categoryId: 'cat-1',
        name: 'خلع ضرس عقل',
        kind: 'PROCEDURE',
        pricingType: 'FIXED',
        price: '900',
        providers: [{ doctorId: 'doc-3', price: null, durationMin: null }],
      },
    });
    expect(created.categoryName).toBe('الأسنان');
    expect(created.providers[0].doctorName).toBeTruthy();
    const edited = await call<Service>('PATCH', `/catalog/services/${created.id}`, {
      body: { name: 'خلع ضرس العقل' },
    });
    expect(edited.name).toBe('خلع ضرس العقل');
    const toggled = await call<Service>('PATCH', `/catalog/services/${created.id}/active`, {
      body: { isActive: false },
    });
    expect(toggled.isActive).toBe(false);
    await call('DELETE', `/catalog/services/${created.id}`);
    expect((await call<Service[]>('GET', '/catalog/services')).length).toBe(list.length);
  });

  it('templates: list and apply', async () => {
    const templates = await call<
      { key: string; categories: { services: { key: string; isExisting: boolean }[] }[] }[]
    >('GET', '/catalog/templates');
    expect(templates.length).toBe(3);
    const dental = templates[0];
    const all = dental.categories.flatMap((c) => c.services);
    expect(all.some((s) => s.isExisting)).toBe(true);
    const result = await call<{ services: number; skipped: number }>(
      'POST',
      '/catalog/templates/apply',
      {
        body: { templateKey: dental.key, serviceKeys: all.map((s) => s.key) },
      }
    );
    expect(result.services).toBeGreaterThan(0);
    expect(result.skipped).toBeGreaterThan(0);
  });

  it('packages: list, get, crud, toggle', async () => {
    const list = await call<Package[]>('GET', '/catalog/packages');
    expect(list.length).toBeGreaterThanOrEqual(4);
    expect(list.some((p) => !p.isActive)).toBe(true);
    expect((await call<Package>('GET', '/catalog/packages/pkg-1')).soldCount).toBeGreaterThan(0);
    const created = await call<Package>('POST', '/catalog/packages', {
      body: {
        categoryId: 'cat-1',
        name: 'باقة تبييض',
        price: '4000',
        validityDays: 60,
        allBranches: true,
        branches: [],
        items: [{ creditType: 'SESSIONS', quantity: 2, categoryId: null, serviceIds: ['svc-4'] }],
      },
    });
    expect(created.items[0].serviceNames).toEqual(['تبييض الأسنان بالليزر']);
    await call('PATCH', `/catalog/packages/${created.id}`, { body: { price: '3800' } });
    const toggled = await call<Package>('PATCH', `/catalog/packages/${created.id}/active`, {
      body: { isActive: false },
    });
    expect(toggled.price).toBe('3800');
    await call('DELETE', `/catalog/packages/${created.id}`);
  });

  it('offers: every type and status, crud, duplicate, pause', async () => {
    const list = await call<Offer[]>('GET', '/catalog/offers');
    expect(list.length).toBeGreaterThanOrEqual(8);
    const statuses = new Set(list.map((o) => o.status));
    ['ACTIVE', 'SCHEDULED', 'PAUSED', 'EXPIRED'].forEach((s) =>
      expect(statuses.has(s as Offer['status'])).toBe(true)
    );
    const types = new Set(list.map((o) => o.type));
    expect(types.size).toBe(5);
    expect((await call<Offer>('GET', '/catalog/offers/off-1')).targets.length).toBeGreaterThan(0);

    const created = await call<Offer>('POST', '/catalog/offers', {
      body: {
        name: 'تجربة',
        label: 'خصم 10%',
        type: 'PERCENT_OFF',
        value: 10,
        startsAt: null,
        endsAt: null,
        isActive: true,
        allBranches: true,
        branchIds: [],
        categoryIds: ['cat-1'],
        serviceIds: [],
        packageIds: [],
      },
    });
    expect(created.status).toBe('ACTIVE');
    expect(created.targets[0].name).toBe('الأسنان');
    const paused = await call<Offer>('PATCH', `/catalog/offers/${created.id}/active`, {
      body: { isActive: false },
    });
    expect(paused.status).toBe('PAUSED');
    const edited = await call<Offer>('PATCH', `/catalog/offers/${created.id}`, {
      body: { label: 'خصم 12%', value: 12 },
    });
    expect(edited.value).toBe(12);
    const copy = await call<Offer>('POST', `/catalog/offers/${created.id}/duplicate`);
    expect(copy.isActive).toBe(false);
    await call('DELETE', `/catalog/offers/${copy.id}`);
    await call('DELETE', `/catalog/offers/${created.id}`);
    expect((await call<Offer[]>('GET', '/catalog/offers')).length).toBe(list.length);
  });
});
