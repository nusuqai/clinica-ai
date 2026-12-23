import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useGetHealthProfileQuery } from '@/apis/services/medical';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { Button, EmptyState, ListSkeleton, QueryState, Text } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import HealthQuestionField from '../../components/HealthQuestionField';
import { orderQuestions } from '../../constants';
import useCanManageMedical from '../../hooks/useCanManageMedical';
import useHealthProfileForm from '../../hooks/useHealthProfileForm';
import styles from './styles';

const EMPTY_DRAFT = { value: null, optionId: null };

/** Edit a patient's health profile answers (`/medical/health-profile/[patientId]`). */
export default function HealthProfileForm() {
  const { patientId } = useLocalSearchParams<{ patientId: string }>();
  const canManage = useCanManageMedical();
  const {
    data: profile,
    isLoading,
    isError,
    refetch,
  } = useGetHealthProfileQuery(patientId, {
    skip: !canManage,
  });
  const form = useHealthProfileForm(profile);
  const sections = (profile?.sections ?? []).filter((section) => section.questions.length > 0);

  if (!canManage) {
    return (
      <ScreenWrapper variant="main">
        <EmptyState
          icon="lock"
          title="NO_PERMISSIONS_TITLE"
          description="NO_PERMISSIONS_DESCRIPTION"
        />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper variant="main" isScrollable>
      {!!profile && <Stack.Screen options={{ title: profile.patientName }} />}
      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        isEmpty={!!profile && !sections.length}
        empty={<EmptyState icon="heartPulse" title="MED_HEALTH_PROFILE_NOT_SET_UP" />}
        loading={<ListSkeleton rows={5} variant="row" hasAvatar={false} />}
      >
        {sections.map((section) => (
          <SectionCard key={section.id}>
            <View style={styles.sectionHeader}>
              <Text variant="lg" autoTranslate={false}>
                {section.title}
              </Text>
              {!!section.description && (
                <Text variant="sm" color="caption" autoTranslate={false}>
                  {section.description}
                </Text>
              )}
            </View>
            <View style={styles.questions}>
              {orderQuestions(section.questions)
                .filter(form.isVisible)
                .map((question) => (
                  <HealthQuestionField
                    key={question.id}
                    question={question}
                    draft={form.drafts[question.id] ?? EMPTY_DRAFT}
                    error={form.errors[question.id]}
                    isFollowUp={!!question.parentId}
                    onChange={(draft) => form.setDraft(question.id, draft)}
                  />
                ))}
            </View>
          </SectionCard>
        ))}
        <Button title="SAVE_CHANGES" isLoading={form.isSaving} onPress={() => form.save()} />
      </QueryState>
    </ScreenWrapper>
  );
}
