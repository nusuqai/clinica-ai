import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { useGetBranchesQuery } from '@/apis/services/branches';
import { LIST_CONTENT_STYLE, ListScreen, ScreenWrapper } from '@/components/shared/layout';
import { EmptyState, ErrorState, FAB, ListSkeleton, Text } from '@/components/shared/ui';
import { FlashList } from '@/components/shared/wrappers';
import Spacing from '@/constants/Spacing';
import useSession from '@/hooks/useSession';
import BranchCard from '../../components/BranchCard';
import useBranchActions from '../../hooks/useBranchActions';
import styles from './styles';

/** Branches (`clinic` or `branches`): cards with a ⋮ menu; adding needs `clinic`. */
export default function BranchesList() {
  const router = useRouter();
  const { can } = useSession();
  const hasAccess = can('clinic') || can('branches');
  const { data, isLoading, isError, refetch } = useGetBranchesQuery(undefined, {
    skip: !hasAccess,
  });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { openActions } = useBranchActions();

  if (!hasAccess) {
    return (
      <ScreenWrapper variant="main">
        <EmptyState
          icon="lock"
          title="BRANCH_NO_ACCESS_TITLE"
          description="NO_PERMISSIONS_DESCRIPTION"
        />
      </ScreenWrapper>
    );
  }

  const refresh = async () => {
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <ListScreen
      header={
        data ? (
          <View style={styles.header}>
            <Text variant="sm" color="caption" autoTranslate={false}>
              {`${data.length} ${t('BRANCH_COUNT_SUFFIX')}`}
            </Text>
          </View>
        ) : undefined
      }
      floating={
        can('clinic') ? (
          <FAB label="BRANCH_ADD" icon="plus" onPress={() => router.push('/branches/new')} />
        ) : undefined
      }
    >
      {isError && !data ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <FlashList
          data={data}
          isLoading={isLoading}
          isRefreshing={isRefreshing}
          onRefresh={() => void refresh()}
          gap={Spacing.x3}
          contentContainerStyle={LIST_CONTENT_STYLE}
          LoadingComponent={<ListSkeleton />}
          EmptyComponent={
            <EmptyState
              icon="building2"
              title="BRANCH_EMPTY_TITLE"
              description="BRANCH_EMPTY_DESCRIPTION"
            />
          }
          renderItem={({ item }) => (
            <BranchCard
              branch={item}
              onPress={() => router.push({ pathname: '/branches/[id]', params: { id: item.id } })}
              onMore={() => void openActions(item)}
            />
          )}
        />
      )}
    </ListScreen>
  );
}
