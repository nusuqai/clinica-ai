import { Branch } from '@/apis/services/branches/types';

export interface BranchCardProps {
  branch: Branch;
  onPress: () => void;
  onMore: () => void;
}
