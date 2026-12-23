import {
  CreditType,
  DateString,
  ID,
  Money,
  PackageLedgerType,
  PackagePaymentStatus,
  PatientPackageSource,
  PatientPackageStatus,
} from '@/apis/@types/common';

/** One credit line of a bought package ("10 sessions", "1500 units"). */
export interface PatientPackageBalance {
  id: ID;
  creditType: CreditType;
  total: number;
  used: number;
  /** Held by upcoming appointments. */
  reserved: number;
  /** What it covers ("ليزر الوجه", "كل خدمات العلاج الطبيعي"). */
  label: string;
}

export interface PatientPackageLedgerEntry {
  id: ID;
  type: PackageLedgerType;
  /** Signed: + adds to the balance, - takes from it. */
  quantity: number;
  /** Which balance line it moved (null for whole-package events like EXTEND). */
  balanceLabel: string | null;
  note: string | null;
  createdByName: string | null;
  createdAt: DateString;
}

export interface PatientPackage {
  id: ID;
  patientId: ID;
  packageId: ID | null;
  branchId: ID;
  branchName: string;
  name: string;
  source: PatientPackageSource;
  offerId: ID | null;
  basePrice: Money;
  pricePaid: Money;
  purchasedAt: DateString;
  /** Last valid day ("YYYY-MM-DD"). */
  expiresAt: DateString;
  status: PatientPackageStatus;
  paymentStatus: PackagePaymentStatus;
  paidAt: DateString | null;
  balances: PatientPackageBalance[];
}

export interface PatientPackageDetail extends PatientPackage {
  patientName: string;
  terms: string | null;
  /** Newest first. */
  ledger: PatientPackageLedgerEntry[];
}

/** What selling a package to a patient in a branch costs today (offer applied). */
export interface PackageSaleQuote {
  packageId: ID;
  name: string;
  basePrice: Money;
  price: Money;
  /** The offer that changed the price, if any. */
  offerLabel: string | null;
  validityDays: number;
  /** Last valid day if bought today ("YYYY-MM-DD"). */
  expiresAt: DateString;
  /** What it includes, one line per balance. */
  includes: string[];
  terms: string | null;
}

export interface PackageSaleQuoteParams {
  packageId: ID;
  branchId: ID;
  patientId: ID;
}

export interface SellPackageBody {
  patientId: ID;
  packageId: ID;
  branchId: ID;
  /** The money was received now. */
  isPaid: boolean;
  note?: string;
}

export type BalanceAdjustDirection = 'ADD' | 'REMOVE';

export interface AdjustBalanceBody {
  balanceId: ID;
  direction: BalanceAdjustDirection;
  quantity: number;
  reason: string;
}

export interface ExtendPackageBody {
  /** New last valid day ("YYYY-MM-DD"). */
  expiresAt: DateString;
  reason: string;
}

export interface CancelPackageBody {
  reason: string;
}
