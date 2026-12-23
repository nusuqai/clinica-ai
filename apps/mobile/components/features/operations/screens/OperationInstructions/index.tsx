import { useEffect } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { t } from 'i18next';
import { useGetOperationQuery, useUpdateOperationMutation } from '@/apis/services/operations';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { Button, EmptyState, FormInput, ListSkeleton, QueryState } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import showSuccessMsg from '@/utils/showSuccessMsg';
import styles from './styles';

interface InstructionsFormValues {
  preOp: string;
  postOp: string;
}

/** Pre-op and post-op instructions (also used by "إرسال للمريض"). */
export default function OperationInstructions() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { can } = useSession();
  const canManage = can('operations');
  const { data, isLoading, isError, refetch } = useGetOperationQuery(id, { skip: !canManage });
  const [updateOperation, { isLoading: isSaving }] = useUpdateOperationMutation();
  const { control, handleSubmit, reset } = useForm<InstructionsFormValues>({
    defaultValues: { preOp: '', postOp: '' },
  });

  useEffect(() => {
    if (data) reset({ preOp: data.preOpInstructions ?? '', postOp: data.postOpInstructions ?? '' });
  }, [data, reset]);

  const submit = handleSubmit(async (values) => {
    try {
      await updateOperation({
        id,
        body: {
          preOpInstructions: values.preOp.trim() || null,
          postOpInstructions: values.postOp.trim() || null,
        },
      }).unwrap();
      showSuccessMsg({ msg: t('SAVED_SUCCESSFULLY') });
      router.back();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  if (!canManage) {
    return (
      <ScreenWrapper variant="main">
        <EmptyState
          icon="lock"
          title="OPS_NO_ACCESS_TITLE"
          description="NO_PERMISSIONS_DESCRIPTION"
        />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper variant="main" isScrollable style={styles.screen}>
      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        loading={<ListSkeleton rows={2} variant="row" hasAvatar={false} />}
      >
        <View style={styles.sections}>
          <SectionCard title="OPS_PREOP">
            <FormInput
              control={control}
              name="preOp"
              placeholder="OPS_PREOP_PLACEHOLDER"
              multiline
              inputStyle={styles.multiline}
            />
          </SectionCard>
          <SectionCard title="OPS_POSTOP">
            <FormInput
              control={control}
              name="postOp"
              placeholder="OPS_POSTOP_PLACEHOLDER"
              multiline
              inputStyle={styles.multiline}
            />
          </SectionCard>
          <Button title="SAVE_CHANGES" onPress={() => submit()} isLoading={isSaving} />
        </View>
      </QueryState>
    </ScreenWrapper>
  );
}
