import { Branch } from '@/apis/@types/branches';

export interface BranchCardProps {
  branch: Branch;
  onPress: () => void;
  onMore: () => void;
}
