import routes from '../handlers/patientPackages';
import { createRouter } from '../router';
import type {
  PackageSaleQuote,
  PatientPackage,
  PatientPackageDetail,
} from '@/apis/services/patientPackages/types';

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

describe('patient packages mocks', () => {
  it('lists packages per patient', async () => {
    const pt1 = await call<PatientPackage[]>('GET', '/patients/pt-1/packages');
    expect(pt1.find((p) => p.packageId === 'pkg-1')?.balances[0].used).toBe(2);
    const pt4 = await call<PatientPackage[]>('GET', '/patients/pt-4/packages');
    expect(pt4.some((p) => p.source === 'OFFER' && p.status === 'EXPIRED')).toBe(true);
    expect(await call<PatientPackage[]>('GET', '/patients/pt-30/packages')).toEqual([]);
  });

  it('detail has a newest-first ledger', async () => {
    const detail = await call<PatientPackageDetail>('GET', '/patient-packages/ppk-1');
    expect(detail.patientName).toBeTruthy();
    expect(detail.ledger.length).toBeGreaterThan(0);
    expect(detail.ledger[0].createdAt >= detail.ledger[detail.ledger.length - 1].createdAt).toBe(
      true
    );
  });

  it('quotes a package with branch price and offer', async () => {
    const quote = await call<PackageSaleQuote>('GET', '/patient-packages/quote', {
      params: { packageId: 'pkg-1', branchId: 'br-1', patientId: 'pt-3' },
    });
    expect(quote.includes.length).toBeGreaterThan(0);
    expect(Number(quote.price)).toBeLessThan(Number(quote.basePrice));
    expect(quote.offerLabel).toBeTruthy();
  });

  it('sells, confirms, adjusts, extends and cancels', async () => {
    const sold = await call<PatientPackageDetail>('POST', '/patient-packages', {
      body: { patientId: 'pt-3', packageId: 'pkg-3', branchId: 'br-1', isPaid: false },
    });
    expect(sold.paymentStatus).toBe('UNPAID');
    expect((await call<PatientPackage[]>('GET', '/patients/pt-3/packages')).length).toBe(1);

    const paid = await call<PatientPackageDetail>(
      'POST',
      `/patient-packages/${sold.id}/confirm-payment`
    );
    expect(paid.paymentStatus).toBe('PAID');

    const adjusted = await call<PatientPackageDetail>(
      'POST',
      `/patient-packages/${sold.id}/adjust`,
      {
        body: { balanceId: sold.balances[0].id, direction: 'ADD', quantity: 1, reason: 'تعويض' },
      }
    );
    expect(adjusted.balances[0].total).toBe(4);
    expect(adjusted.ledger[0].type).toBe('ADJUST');

    const extended = await call<PatientPackageDetail>(
      'POST',
      `/patient-packages/${sold.id}/extend`,
      {
        body: { expiresAt: '2099-01-01', reason: 'سفر' },
      }
    );
    expect(extended.expiresAt).toBe('2099-01-01');

    const cancelled = await call<PatientPackageDetail>(
      'POST',
      `/patient-packages/${sold.id}/cancel`,
      {
        body: { reason: 'طلب المريض' },
      }
    );
    expect(cancelled.status).toBe('CANCELLED');
    expect(cancelled.ledger[0].type).toBe('CANCEL');
  });
});
