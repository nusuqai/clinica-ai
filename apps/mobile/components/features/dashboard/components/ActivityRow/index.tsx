import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Badge, Icon, ListRow } from '@/components/shared/ui';
import { APPOINTMENT_STATUS_META } from '@/constants/StatusMeta';
import { formatRelative } from '@/utils/format';
import { ActivityRowProps } from './types';
import styles from './styles';

/** One "recent activity" entry: a booking or an incoming message. */
export default function ActivityRow({ item }: ActivityRowProps) {
  const router = useRouter();
  const isAppointment = item.kind === 'APPOINTMENT';

  const open = () =>
    isAppointment
      ? router.push({ pathname: '/appointments/[id]', params: { id: item.targetId } })
      : router.push({ pathname: '/inbox/[id]', params: { id: item.targetId } });

  return (
    <ListRow
      leading={
        <View style={styles.iconChip}>
          <Icon name={isAppointment ? 'calendarDays' : 'messageSquare'} size={18} color="action" />
        </View>
      }
      title={item.label}
      subtitle={item.subLabel ?? undefined}
      meta={formatRelative(item.createdAt)}
      trailing={
        item.status ? (
          <Badge
            label={APPOINTMENT_STATUS_META[item.status].label}
            tone={APPOINTMENT_STATUS_META[item.status].tone}
          />
        ) : undefined
      }
      onPress={open}
      showChevron={false}
    />
  );
}
