import { useMemo } from 'react';
import { t } from 'i18next';
import { Category } from '@/apis/services/catalog/types';
import {
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
  useGetCategoriesQuery,
  useReorderCategoriesMutation,
  useUpdateCategoryMutation,
} from '@/apis/services/catalog';
import { LIST_CONTENT_STYLE, ListScreen } from '@/components/shared/layout';
import { EmptyState, ErrorState, FAB, ListSkeleton, Text } from '@/components/shared/ui';
import { FlashList, showActions, showConfirm, showInput } from '@/components/shared/wrappers';
import Spacing from '@/constants/Spacing';
import showSuccessMsg from '@/utils/showSuccessMsg';
import CategoryRow from '../../components/CategoryRow';
import styles from './styles';

/** `/catalog/categories`: add, rename, reorder, enable/disable, delete (unused only). */
export default function Categories() {
  const { data, isLoading, isError, isFetching, refetch } = useGetCategoriesQuery();
  const [createCategory] = useCreateCategoryMutation();
  const [updateCategory] = useUpdateCategoryMutation();
  const [reorderCategories] = useReorderCategoriesMutation();
  const [deleteCategory] = useDeleteCategoryMutation();

  const categories = useMemo(
    () => [...(data ?? [])].sort((a, b) => a.sortOrder - b.sortOrder),
    [data]
  );

  const run = async (action: () => Promise<unknown>, successKey: string) => {
    try {
      await action();
      showSuccessMsg({ msg: t(successKey) });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const add = async () => {
    const name = await showInput({
      title: 'CATALOG_ADD_CATEGORY',
      label: 'NAME',
      placeholder: 'CATALOG_CATEGORY_NAME_PLACEHOLDER',
      isRequired: true,
      confirmTitle: 'ADD',
    });
    if (!name?.trim()) return;
    await run(() => createCategory({ name: name.trim() }).unwrap(), 'CATALOG_CATEGORY_ADDED');
  };

  const move = async (index: number, offset: -1 | 1) => {
    const target = index + offset;
    if (target < 0 || target >= categories.length) return;
    const ids = categories.map((category) => category.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    try {
      await reorderCategories({ ids }).unwrap();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const remove = async (category: Category) => {
    const isUsed = category.servicesCount > 0 || category.packagesCount > 0;
    if (isUsed) {
      const { confirmed } = await showConfirm({
        title: 'CATALOG_CATEGORY_IN_USE_TITLE',
        description: category.isActive
          ? 'CATALOG_CATEGORY_IN_USE_DESCRIPTION'
          : 'CATALOG_CATEGORY_IN_USE_DISABLED_DESCRIPTION',
        confirmTitle: category.isActive ? 'DISABLE' : 'CLOSE',
      });
      if (confirmed && category.isActive) {
        await run(
          () => updateCategory({ id: category.id, body: { isActive: false } }).unwrap(),
          'CATALOG_CATEGORY_DISABLED_MSG'
        );
      }
      return;
    }
    const { confirmed } = await showConfirm({
      title: 'CATALOG_DELETE_CATEGORY_TITLE',
      description: t('CATALOG_DELETE_CATEGORY_DESCRIPTION', { name: category.name }),
      autoTranslate: false,
      confirmTitle: 'DELETE',
      isDestructive: true,
    });
    if (confirmed) await run(() => deleteCategory(category.id).unwrap(), 'DELETED_SUCCESSFULLY');
  };

  const openActions = async (category: Category) => {
    const key = await showActions({
      title: category.name,
      actions: [
        { key: 'rename', label: 'RENAME', icon: 'pencil' },
        {
          key: 'toggle',
          label: category.isActive ? 'DISABLE' : 'ENABLE',
          icon: category.isActive ? 'ban' : 'power',
        },
        { key: 'delete', label: 'DELETE', icon: 'trash2', isDestructive: true },
      ],
    });
    if (key === 'rename') {
      const name = await showInput({
        title: 'RENAME',
        label: 'NAME',
        initialValue: category.name,
        isRequired: true,
      });
      if (name?.trim() && name.trim() !== category.name) {
        await run(
          () => updateCategory({ id: category.id, body: { name: name.trim() } }).unwrap(),
          'SAVED_SUCCESSFULLY'
        );
      }
    }
    if (key === 'toggle') {
      await run(
        () => updateCategory({ id: category.id, body: { isActive: !category.isActive } }).unwrap(),
        category.isActive ? 'CATALOG_CATEGORY_DISABLED_MSG' : 'CATALOG_CATEGORY_ENABLED'
      );
    }
    if (key === 'delete') await remove(category);
  };

  return (
    <ListScreen
      header={
        <Text variant="sm" color="caption" style={styles.hint}>
          CATALOG_CATEGORIES_HINT
        </Text>
      }
      floating={<FAB label="CATALOG_ADD_CATEGORY" icon="plus" onPress={() => add()} />}
    >
      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <FlashList
          data={categories}
          isLoading={isLoading}
          isRefreshing={isFetching && !isLoading}
          onRefresh={refetch}
          gap={Spacing.x3}
          contentContainerStyle={LIST_CONTENT_STYLE}
          LoadingComponent={<ListSkeleton hasAvatar={false} />}
          EmptyComponent={
            <EmptyState
              icon="tags"
              title="CATALOG_NO_CATEGORIES_TITLE"
              description="CATALOG_CATEGORIES_EMPTY_DESCRIPTION"
              action={{ title: 'CATALOG_ADD_CATEGORY', onPress: () => add() }}
            />
          }
          renderItem={({ item, index }) => (
            <CategoryRow
              category={item}
              isFirst={index === 0}
              isLast={index === categories.length - 1}
              onMoveUp={() => move(index, -1)}
              onMoveDown={() => move(index, 1)}
              onMore={() => openActions(item)}
            />
          )}
        />
      )}
    </ListScreen>
  );
}
