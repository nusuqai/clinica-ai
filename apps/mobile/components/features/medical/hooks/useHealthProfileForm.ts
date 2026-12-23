import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { ID } from '@/apis/@types/common';
import {
  HealthAnswerBody,
  HealthQuestion,
  PatientHealthProfile,
} from '@/apis/services/medical/types';
import { useSaveHealthProfileMutation } from '@/apis/services/medical';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { AnswerDraft, answerToDraft, isQuestionVisible } from '../constants';

interface UseHealthProfileFormReturn {
  drafts: Record<ID, AnswerDraft>;
  setDraft: (questionId: ID, draft: AnswerDraft) => void;
  isVisible: (question: HealthQuestion) => boolean;
  /** Error keys per question, shown after a save attempt. */
  errors: Record<ID, string>;
  save: () => Promise<void>;
  isSaving: boolean;
}

const EMPTY: AnswerDraft = { value: null, optionId: null };

/** Validates NUMBER bounds; other types accept anything (required ones may stay empty). */
function questionError(question: HealthQuestion, draft: AnswerDraft): string | null {
  if (question.type !== 'NUMBER' || draft.value === null || draft.value === '') return null;
  const number = Number(draft.value);
  if (Number.isNaN(number)) return 'MED_INVALID_NUMBER';
  if (question.minValue !== null && number < question.minValue) return 'MED_NUMBER_TOO_SMALL';
  if (question.maxValue !== null && number > question.maxValue) return 'MED_NUMBER_TOO_LARGE';
  return null;
}

/** Edit every answer of a patient's health profile and save them together. */
export default function useHealthProfileForm(
  profile: PatientHealthProfile | undefined
): UseHealthProfileFormReturn {
  const router = useRouter();
  const [saveProfile, { isLoading: isSaving }] = useSaveHealthProfileMutation();
  const [drafts, setDrafts] = useState<Record<ID, AnswerDraft>>({});
  const [hasTriedSave, setHasTriedSave] = useState(false);

  const questions = useMemo(
    () => profile?.sections.flatMap((section) => section.questions) ?? [],
    [profile]
  );

  // Start from the saved answers whenever the profile (re)loads.
  const [syncedQuestions, setSyncedQuestions] = useState<HealthQuestion[] | null>(null);
  if (questions !== syncedQuestions) {
    setSyncedQuestions(questions);
    setDrafts(
      Object.fromEntries(questions.map((question) => [question.id, answerToDraft(question.answer)]))
    );
  }

  const isVisible = (question: HealthQuestion) =>
    isQuestionVisible(question, (parentId) => drafts[parentId]?.value);

  const errors = useMemo(() => {
    if (!hasTriedSave) return {};
    const result: Record<ID, string> = {};
    questions.forEach((question) => {
      const error = questionError(question, drafts[question.id] ?? EMPTY);
      if (error) result[question.id] = error;
    });
    return result;
  }, [hasTriedSave, questions, drafts]);

  const save = async () => {
    if (!profile) return;
    setHasTriedSave(true);
    const visible = questions.filter((question) =>
      isQuestionVisible(question, (parentId) => drafts[parentId]?.value)
    );
    if (visible.some((question) => questionError(question, drafts[question.id] ?? EMPTY))) return;

    const answers: HealthAnswerBody[] = visible.map((question) => {
      const draft = drafts[question.id] ?? EMPTY;
      if (question.type === 'SELECT') return { questionId: question.id, optionId: draft.optionId };
      if (question.type === 'NUMBER') {
        return {
          questionId: question.id,
          value: draft.value === null || draft.value === '' ? null : Number(draft.value),
        };
      }
      if (question.type === 'TEXT') {
        const text = typeof draft.value === 'string' ? draft.value.trim() : '';
        return { questionId: question.id, value: text || null };
      }
      return { questionId: question.id, value: draft.value };
    });

    try {
      await saveProfile({ patientId: profile.patientId, body: { answers } }).unwrap();
      showSuccessMsg({ msg: t('MED_HEALTH_PROFILE_SAVED') });
      router.back();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  return {
    drafts,
    setDraft: (questionId, draft) => setDrafts((current) => ({ ...current, [questionId]: draft })),
    isVisible,
    errors,
    save,
    isSaving,
  };
}
