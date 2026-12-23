import { Controller } from 'react-hook-form';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useGetTeamMembersQuery } from '@/apis/services/team';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Avatar,
  Button,
  EmptyState,
  ListRow,
  ListSkeleton,
  QueryState,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import BranchAccessField from '../../components/BranchAccessField';
import RolePickerField from '../../components/RolePickerField';
import useMemberAccessForm from '../../hooks/useMemberAccessForm';
import { getMemberRoleLabel } from '../../utils';
import { validateBranchAccess, validateRoleAccess } from '../../validation';

/** `/team/members/[id]`: change a member's role and branches. */
export default function MemberAccess() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAdmin } = useSession();
  const { member, isLoading, isError, refetch } = useGetTeamMembersQuery(undefined, {
    skip: !isAdmin,
    selectFromResult: (result) => ({
      ...result,
      member: result.data?.find((item) => item.id === id),
    }),
  });
  const { control, submit, isSubmitting } = useMemberAccessForm(member);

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
      <Stack.Screen options={{ title: member?.fullName }} />
      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        isEmpty={!member}
        empty={<EmptyState icon="userRoundX" title="TEAM_MEMBER_NOT_FOUND" />}
        loading={<ListSkeleton rows={4} variant="row" />}
      >
        {!!member && (
          <>
            <ListRow
              isCard
              leading={<Avatar name={member.fullName} />}
              title={member.fullName}
              subtitle={member.email}
              meta={getMemberRoleLabel(member)}
            />
            {member.role !== 'DOCTOR' && (
              <SectionCard title="TEAM_ROLE" subtitle="TEAM_ROLE_SUBTITLE">
                <Controller
                  control={control}
                  name="access"
                  rules={{ validate: validateRoleAccess }}
                  render={({ field: { value, onChange }, fieldState }) => (
                    <RolePickerField
                      value={value}
                      onChange={onChange}
                      error={fieldState.error?.message}
                    />
                  )}
                />
              </SectionCard>
            )}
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
            <Button title="SAVE_CHANGES" onPress={() => submit()} isLoading={isSubmitting} />
          </>
        )}
      </QueryState>
    </ScreenWrapper>
  );
}
