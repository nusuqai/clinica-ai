import { AvailabilityRule } from '@/apis/services/doctors/types';

export interface AvailabilityRuleCardProps {
  rule: AvailabilityRule;
  /** Names of the services the rule is restricted to (empty = all services). */
  serviceNames: string[];
  canManage: boolean;
  isGenerating?: boolean;
  onToggleActive: (isActive: boolean) => void;
  onGenerate: () => void;
  onMorePress: () => void;
}
