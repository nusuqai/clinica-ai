import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { HealthProfileSection, HealthQuestion } from '@/apis/services/medical/types';
import { useGetHealthProfileQuery } from '@/apis/services/medical';
import { Badge, EmptyState, ErrorState, ListSkeleton, Text } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import {
  answerToDraft,
  formatAnswer,
  isAnswered,
  isQuestionVisible,
  orderQuestions,
} from '../../constants';
import useCanManageMedical from '../../hooks/useCanManageMedical';
import { PatientHealthProfileSectionProps } from './types';
import styles from './styles';

/** Answered, visible questions of a section (follow-ups only when revealed). */
function answeredQuestions(section: HealthProfileSection): HealthQuestion[] {
  const byId = new Map(section.questions.map((question) => [question.id, question]));
  return orderQuestions(section.questions).filter(
    (question) =>
      isAnswered(question.answer) &&
      isQuestionVisible(
        question,
        (parentId) => answerToDraft(byId.get(parentId)?.answer ?? null).value
      )
  );
}

/** Patient file: the health profile answers, grouped by section. */
export default function PatientHealthProfileSection({
  patientId,
}: PatientHealthProfileSectionProps) {
  const router = useRouter();
  const canManage = useCanManageMedical();
  const { data, isLoading, isError, refetch } = useGetHealthProfileQuery(patientId, {
    skip: !canManage,
  });

  if (!canManage) return null;

  const hasQuestions = !!data?.sections.some((section) => section.questions.length > 0);
  const sections = (data?.sections ?? [])
    .map((section) => ({ section, questions: answeredQuestions(section) }))
    .filter(({ questions }) => questions.length > 0);

  return (
    <SectionCard
      title="MED_HEALTH_PROFILE"
      action={
        hasQuestions
          ? {
              title: 'EDIT',
              icon: 'pencil',
              onPress: () =>
                router.push({
                  pathname: '/medical/health-profile/[patientId]',
                  params: { patientId },
                }),
            }
          : undefined
      }
    >
      {isLoading ? (
        <ListSkeleton rows={3} variant="row" hasAvatar={false} />
      ) : isError ? (
        <ErrorState isCompact onRetry={refetch} />
      ) : !hasQuestions ? (
        <EmptyState isCompact icon="heartPulse" title="MED_HEALTH_PROFILE_NOT_SET_UP" />
      ) : (
        <View>
          {!!data?.requiredUnansweredCount && (
            <View style={styles.badgeRow}>
              <Badge
                tone="warning"
                icon="circleAlert"
                autoTranslate={false}
                label={t('MED_REQUIRED_UNANSWERED', { count: data.requiredUnansweredCount })}
              />
            </View>
          )}
          {sections.length ? (
            sections.map(({ section, questions }, index) => (
              <View key={section.id} style={[styles.section, index > 0 && styles.sectionDivider]}>
                <Text variant="sm" fontFamily="font700" color="primary" autoTranslate={false}>
                  {section.title}
                </Text>
                {questions.map((question) => (
                  <View key={question.id} style={styles.answer}>
                    <View style={styles.labelRow}>
                      <Text
                        variant="xsm"
                        color="caption"
                        autoTranslate={false}
                        style={styles.labelText}
                      >
                        {question.label}
                      </Text>
                      {question.audience === 'STAFF' && (
                        <Badge tone="info" icon="lock" label="MED_STAFF_ONLY" />
                      )}
                    </View>
                    <Text variant="md" color="heading" autoTranslate={false}>
                      {question.answer ? formatAnswer(question, question.answer) : ''}
                    </Text>
                  </View>
                ))}
              </View>
            ))
          ) : (
            <EmptyState isCompact icon="clipboardList" title="MED_NO_ANSWERS" />
          )}
        </View>
      )}
    </SectionCard>
  );
}
