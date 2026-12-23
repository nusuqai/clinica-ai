import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { useGetBranchOptionsQuery } from '@/apis/services/lookups';
import { useGetClinicRolesQuery, useGetTeamMembersQuery } from '@/apis/services/team';
import { LIST_CONTENT_STYLE, ListScreen } from '@/components/shared/layout';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  EmptyState,
  ErrorState,
  FAB,
  ListSkeleton,
  SegmentedControl,
  Text,
} from '@/components/shared/ui';
import { FlashList } from '@/components/shared/wrappers';
import Spacing from '@/constants/Spacing';
import useSession from '@/hooks/useSession';
import MemberRow from '../../components/MemberRow';
import RoleRow from '../../components/RoleRow';
import useMemberActions from '../../hooks/useMemberActions';
import { getBranchesSummary } from '../../utils';
import styles from './styles';

type TeamTab = 'members' | 'roles';

const TABS = [
  { value: 'members' as const, label: 'TEAM_TAB_MEMBERS' },
  { value: 'roles' as const, label: 'TEAM_TAB_ROLES' },
];

/** Team (admin only): members with their roles/branches, and custom roles. */
export default function Team() {
  const router = useRouter();
  const { isAdmin } = useSession();
  const [tab, setTab] = useState<TeamTab>('members');
  const membersQuery = useGetTeamMembersQuery(undefined, { skip: !isAdmin || tab !== 'members' });
  const rolesQuery = useGetClinicRolesQuery(undefined, { skip: !isAdmin || tab !== 'roles' });
  const { data: branches } = useGetBranchOptionsQuery(undefined, { skip: !isAdmin });
  const openMemberActions = useMemberActions();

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

  const activeQuery = tab === 'members' ? membersQuery : rolesQuery;
  const count = activeQuery.data?.length;
  const subtitle =
    count === undefined
      ? undefined
      : `${count} ${t(tab === 'members' ? 'TEAM_MEMBERS_COUNT_SUFFIX' : 'TEAM_ROLES_COUNT_SUFFIX')}`;

  return (
    <ListScreen
      header={
        <View style={styles.header}>
          <SegmentedControl options={TABS} value={tab} onChange={setTab} />
          {!!subtitle && (
            <Text variant="sm" color="caption" autoTranslate={false}>
              {subtitle}
            </Text>
          )}
        </View>
      }
      floating={
        tab === 'members' ? (
          <FAB
            label="TEAM_ADD_MEMBER"
            icon="userPlus"
            onPress={() => router.push('/team/invite')}
          />
        ) : (
          <FAB label="TEAM_NEW_ROLE" icon="plus" onPress={() => router.push('/team/roles/new')} />
        )
      }
    >
      {tab === 'members' ? (
        membersQuery.isError ? (
          <ErrorState onRetry={membersQuery.refetch} />
        ) : (
          <FlashList
            data={membersQuery.data}
            isLoading={membersQuery.isLoading}
            isRefreshing={membersQuery.isFetching && !membersQuery.isLoading}
            onRefresh={() => void membersQuery.refetch()}
            gap={Spacing.x3}
            contentContainerStyle={LIST_CONTENT_STYLE}
            LoadingComponent={<ListSkeleton />}
            EmptyComponent={
              <EmptyState
                icon="users"
                title="TEAM_NO_MEMBERS_TITLE"
                description="TEAM_NO_MEMBERS_DESCRIPTION"
              />
            }
            renderItem={({ item }) => (
              <MemberRow
                member={item}
                branchesLabel={getBranchesSummary(item, branches)}
                onMorePress={item.isMe ? undefined : () => void openMemberActions(item)}
              />
            )}
          />
        )
      ) : rolesQuery.isError ? (
        <ErrorState onRetry={rolesQuery.refetch} />
      ) : (
        <FlashList
          data={rolesQuery.data}
          isLoading={rolesQuery.isLoading}
          isRefreshing={rolesQuery.isFetching && !rolesQuery.isLoading}
          onRefresh={() => void rolesQuery.refetch()}
          gap={Spacing.x3}
          contentContainerStyle={LIST_CONTENT_STYLE}
          LoadingComponent={<ListSkeleton hasAvatar={false} />}
          EmptyComponent={
            <EmptyState
              icon="shieldCheck"
              title="TEAM_NO_ROLES_TITLE"
              description="TEAM_NO_ROLES_DESCRIPTION"
              action={{ title: 'TEAM_CREATE_ROLE', onPress: () => router.push('/team/roles/new') }}
            />
          }
          renderItem={({ item }) => (
            <RoleRow
              role={item}
              onPress={() => router.push({ pathname: '/team/roles/[id]', params: { id: item.id } })}
            />
          )}
        />
      )}
    </ListScreen>
  );
}
