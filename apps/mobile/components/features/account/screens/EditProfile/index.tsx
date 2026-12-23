import { useEffect } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { t } from 'i18next';
import { useGetMyProfileQuery, useUpdateMyProfileMutation } from '@/apis/services/account';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { Button, FormInput, Icon, ListSkeleton, QueryState } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import showSuccessMsg from '@/utils/showSuccessMsg';
import styles from './styles';

interface EditProfileValues {
  fullName: string;
  phone: string;
  bio: string;
}

/** Edit my name and phone (and bio for doctors). */
export default function EditProfile() {
  const router = useRouter();
  const { isDoctor } = useSession();
  const { data: profile, isLoading, isError, refetch } = useGetMyProfileQuery();
  const [updateProfile, { isLoading: isSaving }] = useUpdateMyProfileMutation();
  const { control, handleSubmit, reset } = useForm<EditProfileValues>({
    defaultValues: { fullName: '', phone: '', bio: '' },
  });

  useEffect(() => {
    if (profile)
      reset({ fullName: profile.fullName, phone: profile.phone ?? '', bio: profile.bio ?? '' });
  }, [profile, reset]);

  const submit = handleSubmit(async (values) => {
    try {
      await updateProfile({
        fullName: values.fullName.trim(),
        phone: values.phone.trim() || null,
        ...(isDoctor ? { bio: values.bio.trim() || null } : {}),
      }).unwrap();
      showSuccessMsg({ msg: t('PROFILE_UPDATED') });
      router.back();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  return (
    <ScreenWrapper variant="main" isScrollable>
      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        loading={<ListSkeleton rows={3} variant="row" hasAvatar={false} />}
      >
        <SectionCard>
          <View style={styles.fields}>
            <FormInput
              control={control}
              name="fullName"
              label="FULL_NAME"
              placeholder="FULL_NAME_PLACEHOLDER"
              rules={{ required: 'FIELD_REQUIRED' }}
            />
            <FormInput
              control={control}
              name="phone"
              label="PHONE"
              placeholder="PHONE_PLACEHOLDER"
              keyboardType="phone-pad"
              isOptional
              prefix={<Icon name="phone" size={18} color="caption" />}
            />
            {isDoctor && (
              <FormInput
                control={control}
                name="bio"
                label="BIO"
                placeholder="BIO_PLACEHOLDER"
                isOptional
                multiline
                inputStyle={styles.multiline}
              />
            )}
          </View>
        </SectionCard>
        <Button title="SAVE_CHANGES" onPress={() => submit()} isLoading={isSaving} />
      </QueryState>
    </ScreenWrapper>
  );
}
