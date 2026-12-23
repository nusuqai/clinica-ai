import { HealthQuestion } from '@/apis/services/medical/types';
import { AnswerDraft } from '../../constants';

export interface HealthQuestionFieldProps {
  question: HealthQuestion;
  draft: AnswerDraft;
  onChange: (draft: AnswerDraft) => void;
  /** Translation key. */
  error?: string;
  /** Follow-up questions are indented under their parent. */
  isFollowUp?: boolean;
}
