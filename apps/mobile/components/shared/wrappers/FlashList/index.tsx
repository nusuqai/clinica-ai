import React, { JSX } from 'react';
import { ActivityIndicator, View, StyleSheet, RefreshControl } from 'react-native';
import { FlashList, FlashListProps } from '@shopify/flash-list';
import { COLORS } from '@/constants/Colors';
import Spacing from '@/constants/Spacing';
import { NoResults } from '@/components/shared/ui';
import { theme } from '@/utils/getTheme';

interface FlashListWrapperProps<T> extends Omit<FlashListProps<T>, 'data' | 'renderItem'> {
  data: T[] | undefined;
  /** First load: shows `LoadingComponent` (or a spinner) instead of the list. */
  isLoading?: boolean;
  /** A next page is loading: shows a spinner in the footer. */
  isLoadingMore?: boolean;
  isRefreshing?: boolean;
  gap?: number;
  renderItem: ({ item, index }: { item: T; index: number }) => JSX.Element;
  onEndReached?: () => void;
  onRefresh?: () => void;
  /** Rendered while `isLoading` and there is no data yet (e.g. skeleton rows). */
  LoadingComponent?: JSX.Element;
  /** Rendered when loading finished with no items. Defaults to `NoResults`. */
  EmptyComponent?: JSX.Element;
}

/**
 * FlashList (v2) with loading, empty, refresh and load-more states built in.
 * FlashList v2 measures items itself, so no `estimatedItemSize` is needed.
 */
export default function FlashListWrapper<T extends { id: string | number }>({
  data,
  isLoading,
  isLoadingMore,
  isRefreshing = false,
  gap,
  renderItem,
  onEndReached,
  onRefresh,
  LoadingComponent,
  EmptyComponent,
  ListFooterComponent,
  ...flashListProps
}: FlashListWrapperProps<T>) {
  if (isLoading && (!data || data.length === 0)) {
    return (
      LoadingComponent || (
        <View style={styles.centered}>
          <ActivityIndicator size="small" color={COLORS[theme].icon.action} />
        </View>
      )
    );
  }

  const renderFooter = () => {
    if (isLoadingMore) {
      return <ActivityIndicator size="small" style={styles.footer} />;
    }
    return ListFooterComponent ? <>{ListFooterComponent}</> : null;
  };

  return (
    <FlashList
      data={data}
      renderItem={renderItem}
      ItemSeparatorComponent={gap ? () => <View style={{ height: gap }} /> : undefined}
      keyExtractor={(item) => String(item.id)}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.4}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={COLORS[theme].icon.action}
            colors={[COLORS[theme].icon.action]}
          />
        ) : undefined
      }
      ListEmptyComponent={EmptyComponent || <NoResults />}
      ListFooterComponent={renderFooter}
      showsVerticalScrollIndicator={false}
      {...flashListProps}
    />
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.x8,
  },
  footer: {
    marginVertical: Spacing.x7,
  },
});
