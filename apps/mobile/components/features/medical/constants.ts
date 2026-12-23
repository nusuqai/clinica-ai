import { t } from 'i18next';
import { ProcedureKind } from '@/apis/@types/common';
import { HealthAnswer, HealthQuestion } from '@/apis/services/medical/types';
import { formatNumber } from '@/utils/format';

export const PROCEDURE_KINDS: ProcedureKind[] = [
  'EXAMINATION',
  'LAB',
  'IMAGING',
  'SURGERY',
  'THERAPY',
  'OTHER',
];

/** Label key per procedure kind (فحص، تحليل، أشعة...). */
export const PROCEDURE_KIND_LABELS: Record<ProcedureKind, string> = {
  EXAMINATION: 'MED_PROCEDURE_EXAMINATION',
  LAB: 'MED_PROCEDURE_LAB',
  IMAGING: 'MED_PROCEDURE_IMAGING',
  SURGERY: 'MED_PROCEDURE_SURGERY',
  THERAPY: 'MED_PROCEDURE_THERAPY',
  OTHER: 'MED_PROCEDURE_OTHER',
};

/** A draft answer while editing (value for TEXT/NUMBER/BOOLEAN, optionId for SELECT). */
export interface AnswerDraft {
  value: string | boolean | null;
  optionId: string | null;
}

export const answerToDraft = (answer: HealthAnswer | null): AnswerDraft => ({
  value:
    answer?.value === null || answer?.value === undefined
      ? null
      : typeof answer.value === 'boolean'
        ? answer.value
        : String(answer.value),
  optionId: answer?.optionId ?? null,
});

/** Follow-ups show only when their BOOLEAN parent's answer matches `showWhen`. */
export function isQuestionVisible(
  question: HealthQuestion,
  parentValue: (parentId: string) => AnswerDraft['value'] | undefined
) {
  if (!question.parentId) return true;
  return parentValue(question.parentId) === question.showWhen;
}

export const isAnswered = (answer: HealthAnswer | null) =>
  !!answer && ((answer.value !== null && answer.value !== '') || !!answer.optionId);

/** Readable answer: yes/no, the chosen option, the number with its unit, or the text. */
export function formatAnswer(question: HealthQuestion, answer: HealthAnswer) {
  switch (question.type) {
    case 'BOOLEAN':
      return t(answer.value ? 'YES' : 'NO');
    case 'SELECT':
      return answer.optionLabel ?? '';
    case 'NUMBER':
      return `${formatNumber(answer.value as number | string)}${question.unit ? ` ${question.unit}` : ''}`;
    default:
      return String(answer.value ?? '');
  }
}

/** Top-level questions in order, each followed by its follow-ups. */
export function orderQuestions(questions: HealthQuestion[]): HealthQuestion[] {
  const ids = new Set(questions.map((question) => question.id));
  const roots = questions.filter((question) => !question.parentId || !ids.has(question.parentId));
  return roots.flatMap((root) => [
    root,
    ...questions.filter((question) => question.parentId === root.id),
  ]);
}
