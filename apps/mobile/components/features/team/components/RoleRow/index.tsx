import { View } from 'react-native';
import { t } from 'i18next';
import { Badge, Icon, ListRow } from '@/components/shared/ui';
import { RoleRowProps } from './types';
import styles from './styles';

/** One custom role with its permission and member counts. */
export default function RoleRow({ role, onPress }: RoleRowProps) {
  return (
    <ListRow
      isCard
      leading={
        <View style={styles.icon}>
          <Icon name="shieldCheck" size={20} color="action" />
        </View>
      }
      title={role.name}
      subtitle={role.description ?? undefined}
      meta={`${role.permissions.length} ${t('TEAM_PERMISSIONS_COUNT_SUFFIX')}`}
      trailing={
        <Badge
          label={`${role.membersCount} ${t('TEAM_MEMBERS_COUNT_SUFFIX')}`}
          autoTranslate={false}
          tone={role.membersCount ? 'primary' : 'neutral'}
          size="sm"
        />
      }
      onPress={onPress}
    />
  );
}
