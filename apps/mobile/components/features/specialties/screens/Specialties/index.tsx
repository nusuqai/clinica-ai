import { useState } from 'react';
import { View } from 'react-native';
import { t } from 'i18next';
import { Specialty } from '@/apis/services/specialties/types';
import {
  useCreateSpecialtyMutation,
  useDeleteSpecialtyMutation,
  useGetSpecialtiesQuery,
  useUpdateSpecialtyMutation,
} from '@/apis/services/specialties';
import { LIST_CONTENT_STYLE, ListScreen } from '@/components/shared/layout';
import { Button, EmptyState, ErrorState, Input, ListSkeleton, Text } from '@/components/shared/ui';
import { FlashList, showConfirm, showInput } from '@/components/shared/wrappers';
import Spacing from '@/constants/Spacing';
import useSession from '@/hooks/useSession';
import showSuccessMsg from '@/utils/showSuccessMsg';
import SpecialtyRow from '../../components/SpecialtyRow';
import styles from './styles';

/** Clinic specialties: inline add, rename, delete. */
export default function Specialties() {
  const { can } = useSession();
  const canManage = can('clinic');
  const { data, isLoading, isError, refetch, isFetching } = useGetSpecialtiesQuery(undefined, {
    skip: !canManage,
  });
  const [createSpecialty, { isLoading: isCreating }] = useCreateSpecialtyMutation();
  const [updateSpecialty] = useUpdateSpecialtyMutation();
  const [deleteSpecialty] = useDeleteSpecialtyMutation();
  const [name, setName] = useState('');

  const add = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    try {
      await createSpecialty({ name: trimmed }).unwrap();
      setName('');
      showSuccessMsg({ msg: t('SPECIALTIES_ADDED') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const rename = async (specialty: Specialty) => {
    const value = await showInput({
      title: 'SPECIALTIES_RENAME_TITLE',
      label: 'SPECIALTIES_NAME',
      initialValue: specialty.name,
      isRequired: true,
    });
    if (!value?.trim() || value.trim() === specialty.name) return;
    try {
      await updateSpecialty({ id: specialty.id, body: { name: value.trim() } }).unwrap();
      showSuccessMsg({ msg: t('SAVED_SUCCESSFULLY') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const remove = async (specialty: Specialty) => {
    const { confirmed } = await showConfirm({
      title: 'SPECIALTIES_DELETE_TITLE',
      description: specialty.doctorsCount
        ? 'SPECIALTIES_DELETE_WITH_DOCTORS'
        : 'DELETE_CONFIRM_DESCRIPTION',
      confirmTitle: 'DELETE',
      isDestructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteSpecialty(specialty.id).unwrap();
      showSuccessMsg({ msg: t('DELETED_SUCCESSFULLY') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  if (!canManage) {
    return (
      <ListScreen>
        <EmptyState icon="lock" title="SPECIALTIES_NO_PERMISSION" />
      </ListScreen>
    );
  }

  return (
    <ListScreen
      header={
        <View style={styles.header}>
          {!!data && (
            <Text variant="sm" color="caption" autoTranslate={false}>
              {`${data.length} ${t('SPECIALTIES_COUNT_SUFFIX')}`}
            </Text>
          )}
          <View style={styles.addRow}>
            <View style={styles.addInput}>
              <Input
                placeholder="SPECIALTIES_ADD_PLACEHOLDER"
                value={name}
                onChange={setName}
                returnKeyType="done"
                onSubmitEditing={() => add()}
              />
            </View>
            <Button
              title="ADD"
              size="md"
              isLoading={isCreating}
              disabled={!name.trim()}
              onPress={() => add()}
            />
          </View>
        </View>
      }
    >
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
              icon="stethoscope"
              title="SPECIALTIES_EMPTY_TITLE"
              description="SPECIALTIES_EMPTY_DESCRIPTION"
            />
          }
          renderItem={({ item }) => (
            <SpecialtyRow
              specialty={item}
              onRename={() => rename(item)}
              onDelete={() => remove(item)}
            />
          )}
        />
      )}
    </ListScreen>
  );
}
