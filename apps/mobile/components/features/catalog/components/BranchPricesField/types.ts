import { BranchOption } from '@/apis/@types/lookups';

export interface BranchPriceValue {
  branchId: string;
  /** Typed price override; empty = the base price. */
  price: string;
}

export interface BranchPricesFieldProps {
  branches: BranchOption[];
  /** Every branch is included: only the price overrides are edited. */
  allBranches: boolean;
  value: BranchPriceValue[];
  onChange: (value: BranchPriceValue[]) => void;
  error?: string;
}
