import { ID } from '@/apis/@types/common';

export interface BranchAccessValue {
  allBranches: boolean;
  branchIds: ID[];
}

export interface BranchAccessFieldProps {
  value: BranchAccessValue;
  onChange: (value: BranchAccessValue) => void;
  /** Translation key. */
  error?: string;
}
