import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useGetPackagesQuery } from '@/apis/services/catalog';
import { LIST_CONTENT_STYLE } from '@/components/shared/layout';
import { EmptyState, ErrorState, FAB, ListSkeleton } from '@/components/shared/ui';
import { FlashList } from '@/components/shared/wrappers';
import GLOBAL_STYLES from '@/constants/GlobalStyles';
import Spacing from '@/constants/Spacing';
import usePackageActions from '../../hooks/usePackageActions';
import PackageRow from '../PackageRow';

/** The clinic's packages (credit bundles sold to patients). */
export default function PackagesTab() {
  const router = useRouter();
  const { data, isLoading, isError, isFetching, refetch } = useGetPackagesQuery();
  const { edit, openActions } = usePackageActions();

  return (
    <View style={GLOBAL_STYLES.fullSize}>
      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <FlashList
          data={data}
          isLoading={isLoading}
          isRefreshing={isFetching && !isLoading}
          onRefresh={refetch}
          gap={Spacing.x3}
          contentContainerStyle={LIST_CONTENT_STYLE}
          LoadingComponent={<ListSkeleton hasAvatar={false} />}
          EmptyComponent={
            <EmptyState
              icon="package"
              title="PKG_EMPTY_TITLE"
              description="PKG_EMPTY_DESCRIPTION"
            />
          }
          renderItem={({ item }) => (
            <PackageRow pkg={item} onPress={() => edit(item)} onMore={() => openActions(item)} />
          )}
        />
      )}
      <FAB label="PKG_ADD" icon="plus" onPress={() => router.push('/catalog/packages/new')} />
    </View>
  );
}
