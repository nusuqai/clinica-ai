import { View } from 'react-native';
import { Controller } from 'react-hook-form';
import { Stack, useLocalSearchParams } from 'expo-router';
import { t } from 'i18next';
import { ALL_PERMISSIONS } from '@/apis/services/auth/types';
import { useGetClinicRoleQuery } from '@/apis/services/team';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Button,
  EmptyState,
  FormInput,
  Icon,
  ListSkeleton,
  QueryState,
  Text,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import PermissionsField from '../../components/PermissionsField';
import useRoleForm from '../../hooks/useRoleForm';
import styles from './styles';

/** `/team/roles/new` and `/team/roles/[id]`: a custom role's name and permissions. */
export default function RoleForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;
  const { isAdmin } = useSession();
  const roleQuery = useGetClinicRoleQuery(id ?? '', { skip: !isEdit || !isAdmin });
  const role = roleQuery.data;
  const { control, submit, remove, isSubmitting, isDeleting } = useRoleForm(role);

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
      {isEdit && <Stack.Screen options={{ title: role?.name }} />}
      <QueryState
        isLoading={isEdit && roleQuery.isLoading}
        isError={isEdit && roleQuery.isError}
        onRetry={roleQuery.refetch}
        loading={<ListSkeleton rows={6} variant="row" hasAvatar={false} />}
      >
        <SectionCard title="TEAM_ROLE_DETAILS">
          <View style={styles.fields}>
            <FormInput
              control={control}
              name="name"
              label="TEAM_ROLE_NAME"
              placeholder="TEAM_ROLE_NAME_PLACEHOLDER"
              rules={{ required: 'FIELD_REQUIRED' }}
            />
            <FormInput
              control={control}
              name="description"
              label="DESCRIPTION"
              placeholder="TEAM_ROLE_DESCRIPTION_PLACEHOLDER"
              isOptional
              multiline
              inputStyle={styles.multiline}
            />
          </View>
        </SectionCard>

        <Controller
          control={control}
          name="permissions"
          rules={{ validate: (value) => value.length > 0 || 'TEAM_PICK_PERMISSION_ERROR' }}
          render={({ field: { value, onChange }, fieldState }) => (
            <SectionCard
              title="TEAM_PERMISSIONS"
              subtitle={`${value.length} / ${ALL_PERMISSIONS.length}`}
              action={
                value.length === ALL_PERMISSIONS.length
                  ? { title: 'TEAM_CLEAR_ALL', onPress: () => onChange([]) }
                  : { title: 'TEAM_SELECT_ALL', onPress: () => onChange([...ALL_PERMISSIONS]) }
              }
            >
              <View style={styles.hint}>
                <Icon name="info" size={16} color="info" />
                <Text variant="sm" color="info" style={styles.hintText}>
                  TEAM_SCOPE_HINT
                </Text>
              </View>
              <PermissionsField
                value={value}
                onChange={onChange}
                error={fieldState.error?.message}
              />
            </SectionCard>
          )}
        />

        <Button
          title={isEdit ? 'SAVE_CHANGES' : 'TEAM_CREATE_ROLE'}
          onPress={() => submit()}
          isLoading={isSubmitting}
        />

        {!!role && (
          <View style={styles.danger}>
            {role.membersCount > 0 && (
              <View style={[styles.hint, styles.blocked]}>
                <Icon name="circleAlert" size={16} color="warning" />
                <Text variant="sm" color="warning" style={styles.hintText} autoTranslate={false}>
                  {t('TEAM_DELETE_ROLE_BLOCKED', { count: role.membersCount })}
                </Text>
              </View>
            )}
            <Button
              title="TEAM_DELETE_ROLE"
              variant="destructive"
              prefix={<Icon name="trash2" size={18} color="onAction" />}
              disabled={role.membersCount > 0}
              isLoading={isDeleting}
              onPress={() => void remove()}
            />
          </View>
        )}
      </QueryState>
    </ScreenWrapper>
  );
}
