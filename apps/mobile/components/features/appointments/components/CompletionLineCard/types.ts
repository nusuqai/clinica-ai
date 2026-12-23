import { CompletionLine } from '@/apis/services/appointments/types';
import { CompletionLineState } from '../../hooks/useCompleteVisit';

export interface CompletionLineCardProps {
  line: CompletionLine;
  state: CompletionLineState | undefined;
  onChange: (patch: Partial<CompletionLineState>) => void;
  /** Translation key. */
  error?: string;
}
