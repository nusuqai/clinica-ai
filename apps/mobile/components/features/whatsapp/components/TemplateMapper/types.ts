import { ApprovedTemplate, PlaceholderToken } from '@/apis/services/whatsapp/types';

export interface TemplateMapperProps {
  templates: ApprovedTemplate[];
  isLoading?: boolean;
  /** Selected template name ('' = none). */
  templateName: string;
  onTemplateChange: (template: ApprovedTemplate | null) => void;
  /** Token per variable, in order. '' = not mapped yet. */
  variableMap: string[];
  onVariableChange: (index: number, token: string) => void;
  placeholders: PlaceholderToken[];
}
