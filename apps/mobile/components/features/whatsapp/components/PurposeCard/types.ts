import { AppointmentTemplatePurpose } from '@/apis/@types/common';
import { AppointmentTemplate, ApprovedTemplate, PlaceholderToken } from '@/apis/@types/whatsapp';
import { AutomationMode } from '../../hooks/usePurposeTemplateForm';

export interface PurposeCardProps {
  purpose: AppointmentTemplatePurpose;
  /** Null when nothing is configured for this purpose yet. */
  template: AppointmentTemplate | null;
  mode: AutomationMode;
  placeholders: PlaceholderToken[];
  /** Official number only. */
  approvedTemplates: ApprovedTemplate[];
  isTemplatesLoading?: boolean;
}
