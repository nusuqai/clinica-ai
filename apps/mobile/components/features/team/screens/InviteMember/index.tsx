import { View } from 'react-native';
import { Controller } from 'react-hook-form';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { Button, EmptyState, FormInput, Icon, Text } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import BranchAccessField from '../../components/BranchAccessField';
import RolePickerField from '../../components/RolePickerField';
import useInviteMemberForm from '../../hooks/useInviteMemberForm';
import { EMAIL_PATTERN, validateBranchAccess, validateRoleAccess } from '../../validation';
import styles from './styles';

/** `/team/invite`: add a member by email (they receive an invite to set a password). */
export default function InviteMember() {
  const { isAdmin } = useSession();
  const { control, submit, isSubmitting } = useInviteMemberForm();

  if (!isAdmin) {
    return (
      <ScreenWrapper variant="main" justifyContent="center">
        <EmptyState
          icon="lock"
          title="TEAM_ADMIN_ONLY_TITLE"
          description="TEAM_ADMIN_ONLY_DESCRIPTION"
        />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper variant="main" isScrollable>
      <SectionCard title="TEAM_MEMBER_DETAILS">
        <View style={styles.fields}>
          <FormInput
            control={control}
            name="fullName"
            label="FULL_NAME"
            placeholder="FULL_NAME_PLACEHOLDER"
            rules={{ required: 'FIELD_REQUIRED' }}
            autoCapitalize="words"
          />
          <FormInput
            control={control}
            name="email"
            label="EMAIL"
            placeholder="EMAIL_PLACEHOLDER"
            keyboardType="email-address"
            autoCapitalize="none"
            rules={{
              required: 'FIELD_REQUIRED',
              validate: (value: string) => EMAIL_PATTERN.test(value.trim()) || 'INVALID_EMAIL',
            }}
            prefix={<Icon name="mail" size={18} color="caption" />}
          />
          <Text variant="sm" color="caption">
            TEAM_INVITE_HINT
          </Text>
        </View>
      </SectionCard>

      <SectionCard title="TEAM_ROLE" subtitle="TEAM_ROLE_SUBTITLE">
        <Controller
          control={control}
          name="access"
          rules={{ validate: validateRoleAccess }}
          render={({ field: { value, onChange }, fieldState }) => (
            <RolePickerField value={value} onChange={onChange} error={fieldState.error?.message} />
          )}
        />
      </SectionCard>

      <SectionCard title="TEAM_BRANCHES" subtitle="TEAM_BRANCHES_SUBTITLE">
        <Controller
          control={control}
          name="branches"
          rules={{ validate: validateBranchAccess }}
          render={({ field: { value, onChange }, fieldState }) => (
            <BranchAccessField
              value={value}
              onChange={onChange}
              error={fieldState.error?.message}
            />
          )}
        />
      </SectionCard>

      <Button
        title="TEAM_SEND_INVITE"
        prefix={<Icon name="send" size={18} color="onAction" />}
        onPress={() => submit()}
        isLoading={isSubmitting}
      />
    </ScreenWrapper>
  );
}
