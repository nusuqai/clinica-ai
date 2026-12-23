import { View } from 'react-native';
import { t } from 'i18next';
import { Avatar, Badge, IconButton, ListRow } from '@/components/shared/ui';
import { formatDate } from '@/utils/format';
import { getMemberRoleLabel } from '../../utils';
import { MemberRowProps } from './types';
import styles from './styles';

/** One team member: identity, role, branches, join date and status badges. */
export default function MemberRow({ member, branchesLabel, onMorePress }: MemberRowProps) {
  return (
    <ListRow
      isCard
      leading={<Avatar name={member.fullName} />}
      title={member.fullName}
      subtitle={member.email}
      meta={`${branchesLabel} · ${t('TEAM_JOINED')} ${formatDate(member.createdAt)}`}
      footer={
        <View style={styles.badges}>
          <Badge
            label={getMemberRoleLabel(member)}
            autoTranslate={false}
            tone={member.role === 'ADMIN' ? 'primary' : 'neutral'}
            size="sm"
          />
          {member.isMe && <Badge label="TEAM_YOU" tone="info" size="sm" />}
          {!member.hasLoggedIn && (
            <Badge label="TEAM_NOT_LOGGED_IN_YET" tone="warning" size="sm" icon="hourglass" />
          )}
        </View>
      }
      trailing={
        onMorePress ? (
          <IconButton
            icon="ellipsisVertical"
            onPress={onMorePress}
            accessibilityLabel="MORE_ACTIONS"
          />
        ) : undefined
      }
      showChevron={false}
    />
  );
}
