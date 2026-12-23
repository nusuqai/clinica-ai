import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { useGetClinicRolesQuery } from '@/apis/services/team';
import { Button, ListSkeleton, QueryState, Text } from '@/components/shared/ui';
import ChoiceRow from '../ChoiceRow';
import { RolePickerFieldProps } from './types';
import styles from './styles';

/** Clinic manager (all permissions) or one of the clinic's custom roles. */
export default function RolePickerField({ value, onChange, error }: RolePickerFieldProps) {
  const router = useRouter();
  const rolesQuery = useGetClinicRolesQuery();

  return (
    <View style={styles.container}>
      <ChoiceRow
        type="radio"
        label="TEAM_ROLE_CLINIC_MANAGER_FULL"
        autoTranslate
        isSelected={value.role === 'ADMIN'}
        onPress={() => onChange({ role: 'ADMIN', clinicRoleId: null })}
      />
      <QueryState
        isCompact
        isLoading={rolesQuery.isLoading}
        isError={rolesQuery.isError}
        onRetry={rolesQuery.refetch}
        isEmpty={!rolesQuery.data?.length}
        empty={
          <View style={styles.hint}>
            <Text variant="sm" color="caption">
              TEAM_NO_CUSTOM_ROLES_HINT
            </Text>
            <Button
              title="TEAM_CREATE_ROLE"
              variant="link"
              size="sm"
              onPress={() => router.push('/team/roles/new')}
            />
          </View>
        }
        loading={<ListSkeleton rows={2} variant="row" hasAvatar={false} />}
      >
        {rolesQuery.data?.map((role) => (
          <ChoiceRow
            key={role.id}
            type="radio"
            label={role.name}
            description={`${role.permissions.length} ${t('TEAM_PERMISSIONS_COUNT_SUFFIX')}`}
            isSelected={value.role === 'STAFF' && value.clinicRoleId === role.id}
            onPress={() => onChange({ role: 'STAFF', clinicRoleId: role.id })}
          />
        ))}
      </QueryState>
      {!!error && (
        <Text variant="sm" color="danger">
          {error}
        </Text>
      )}
    </View>
  );
}
