import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Category, Service } from '@/apis/services/catalog/types';
import { useGetCategoriesQuery, useGetServicesQuery } from '@/apis/services/catalog';
import { LIST_CONTENT_STYLE } from '@/components/shared/layout';
import {
  Button,
  EmptyState,
  ErrorState,
  FAB,
  Icon,
  ListSkeleton,
  SearchBar,
  Text,
} from '@/components/shared/ui';
import { FlashList } from '@/components/shared/wrappers';
import Spacing from '@/constants/Spacing';
import useServiceActions from '../../hooks/useServiceActions';
import CategoryGroupHeader from '../CategoryGroupHeader';
import ServiceRow from '../ServiceRow';
import styles from './styles';

type Row =
  | {
      id: string;
      type: 'header';
      category: Pick<Category, 'id' | 'name' | 'isActive'>;
      count: number;
    }
  | { id: string; type: 'service'; service: Service }
  | { id: string; type: 'empty' };

/** Services grouped by category (collapsible), searchable by name. */
export default function ServicesTab() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const categoriesQuery = useGetCategoriesQuery();
  const servicesQuery = useGetServicesQuery();
  const { edit, openActions } = useServiceActions();

  const isLoading = categoriesQuery.isLoading || servicesQuery.isLoading;
  const isError = categoriesQuery.isError || servicesQuery.isError;
  const categories = categoriesQuery.data;
  const services = servicesQuery.data;

  const rows = useMemo<Row[]>(() => {
    if (!categories || !services) return [];
    const term = search.trim().toLowerCase();
    const matching = term
      ? services.filter((service) => service.name.toLowerCase().includes(term))
      : services;

    const groups = [...categories]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((category) => ({
        category: { id: category.id, name: category.name, isActive: category.isActive },
        items: matching.filter((service) => service.categoryId === category.id),
      }));
    // Services whose category is not in the list (should not happen) still show.
    const known = new Set(categories.map((category) => category.id));
    matching
      .filter((service) => !known.has(service.categoryId))
      .forEach((service) => {
        let group = groups.find((item) => item.category.id === service.categoryId);
        if (!group) {
          group = {
            category: { id: service.categoryId, name: service.categoryName, isActive: true },
            items: [],
          };
          groups.push(group);
        }
        group.items.push(service);
      });

    return groups
      .filter((group) => !term || group.items.length > 0)
      .flatMap((group): Row[] => {
        const header: Row = {
          id: `header-${group.category.id}`,
          type: 'header',
          category: group.category,
          count: group.items.length,
        };
        if (collapsed.has(group.category.id)) return [header];
        if (!group.items.length)
          return [header, { id: `empty-${group.category.id}`, type: 'empty' }];
        return [
          header,
          ...group.items.map((service): Row => ({ id: service.id, type: 'service', service })),
        ];
      });
  }, [categories, services, search, collapsed]);

  const toggleGroup = (categoryId: string) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(categoryId)) next.delete(categoryId);
      else next.add(categoryId);
      return next;
    });

  const refresh = () => {
    categoriesQuery.refetch();
    servicesQuery.refetch();
  };

  const hasNoCategories = !!categories && categories.length === 0;

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <SearchBar placeholder="CATALOG_SEARCH_SERVICES" onSearch={setSearch} />
        <View style={styles.links}>
          <Button
            title="CATALOG_CATEGORIES"
            size="sm"
            variant="outlined"
            prefix={<Icon name="tags" size={16} color="action" />}
            onPress={() => router.push('/catalog/categories')}
          />
          <Button
            title="CATALOG_TEMPLATES"
            size="sm"
            variant="outlined"
            prefix={<Icon name="layers" size={16} color="action" />}
            onPress={() => router.push('/catalog/templates')}
          />
        </View>
      </View>

      {isError ? (
        <ErrorState onRetry={refresh} />
      ) : (
        <FlashList
          data={rows}
          isLoading={isLoading}
          isRefreshing={(categoriesQuery.isFetching || servicesQuery.isFetching) && !isLoading}
          onRefresh={refresh}
          gap={Spacing.x2}
          contentContainerStyle={LIST_CONTENT_STYLE}
          getItemType={(item) => item.type}
          LoadingComponent={<ListSkeleton hasAvatar={false} />}
          EmptyComponent={
            hasNoCategories ? (
              <EmptyState
                icon="sparkles"
                title="CATALOG_NO_CATEGORIES_TITLE"
                description="CATALOG_NO_CATEGORIES_DESCRIPTION"
                action={{
                  title: 'CATALOG_START_FROM_TEMPLATE',
                  onPress: () => router.push('/catalog/templates'),
                }}
              />
            ) : (
              <EmptyState icon="search" title="CATALOG_NO_MATCHING_SERVICES" />
            )
          }
          renderItem={({ item }) => {
            if (item.type === 'header') {
              return (
                <CategoryGroupHeader
                  name={item.category.name}
                  count={item.count}
                  isActive={item.category.isActive}
                  isCollapsed={collapsed.has(item.category.id)}
                  onToggle={() => toggleGroup(item.category.id)}
                />
              );
            }
            if (item.type === 'empty') {
              return (
                <Text variant="sm" color="caption" style={styles.emptyCategory}>
                  CATALOG_CATEGORY_EMPTY
                </Text>
              );
            }
            return (
              <ServiceRow
                service={item.service}
                onPress={() => edit(item.service)}
                onMore={() => openActions(item.service)}
              />
            );
          }}
        />
      )}

      <FAB
        label="CATALOG_ADD_SERVICE"
        icon="plus"
        onPress={() => router.push('/catalog/services/new')}
      />
    </View>
  );
}
