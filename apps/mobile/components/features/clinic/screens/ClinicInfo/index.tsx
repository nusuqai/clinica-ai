import { View } from 'react-native';
import { Controller } from 'react-hook-form';
import { useGetClinicInfoQuery } from '@/apis/services/clinic';
import { PhonesEditor, arePhonesValid } from '@/components/features/branches';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { Button, EmptyState, FormInput, ListSkeleton, QueryState } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import SocialsEditor from '../../components/SocialsEditor';
import useClinicInfoForm from '../../hooks/useClinicInfoForm';
import styles from './styles';

/** Clinic profile (`clinic` permission): name, description, phones, social links. */
export default function ClinicInfo() {
  const { can } = useSession();
  const hasAccess = can('clinic');
  const { data, isLoading, isError, refetch } = useGetClinicInfoQuery(undefined, {
    skip: !hasAccess,
  });
  const { control, submit, isSubmitting } = useClinicInfoForm({ clinic: data });

  if (!hasAccess) {
    return (
      <ScreenWrapper variant="main">
        <EmptyState
          icon="lock"
          title="CLINIC_NO_ACCESS_TITLE"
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
        loading={<ListSkeleton rows={4} variant="row" hasAvatar={false} />}
      >
        <View style={styles.sections}>
          <SectionCard title="CLINIC_SECTION_BASICS">
            <View style={styles.fields}>
              <FormInput
                control={control}
                name="name"
                label="CLINIC_NAME"
                placeholder="CLINIC_NAME_PLACEHOLDER"
                rules={{ required: 'FIELD_REQUIRED' }}
              />
              <FormInput
                control={control}
                name="description"
                label="DESCRIPTION"
                placeholder="CLINIC_DESCRIPTION_PLACEHOLDER"
                isOptional
                multiline
                inputStyle={styles.multiline}
              />
            </View>
          </SectionCard>

          <SectionCard title="CLINIC_SECTION_PHONES">
            <Controller
              control={control}
              name="phones"
              rules={{
                validate: (phones) => arePhonesValid(phones) || 'BRANCH_PHONE_NUMBER_REQUIRED',
              }}
              render={({ field: { value, onChange }, fieldState }) => (
                <PhonesEditor value={value} onChange={onChange} error={fieldState.error?.message} />
              )}
            />
          </SectionCard>

          <SectionCard title="CLINIC_SECTION_SOCIALS">
            <Controller
              control={control}
              name="socials"
              rules={{
                validate: (socials) =>
                  socials.every((social) => social.url.trim().length > 0) ||
                  'CLINIC_SOCIAL_URL_REQUIRED',
              }}
              render={({ field: { value, onChange }, fieldState }) => (
                <SocialsEditor
                  value={value}
                  onChange={onChange}
                  error={fieldState.error?.message}
                />
              )}
            />
          </SectionCard>

          <Button title="SAVE_CHANGES" onPress={() => submit()} isLoading={isSubmitting} />
        </View>
      </QueryState>
    </ScreenWrapper>
  );
}
