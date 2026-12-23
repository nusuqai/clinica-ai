import { View } from 'react-native';
import { t } from 'i18next';
import { Avatar, Badge, IconButton, ListRow } from '@/components/shared/ui';
import { DOCTOR_TITLE_LABELS } from '../../constants';
import { DoctorRowProps } from './types';
import styles from './styles';

/** One doctor in the doctors list: identity, title · specialty, bookings, status. */
export default function DoctorRow({ doctor, onPress, onMorePress }: DoctorRowProps) {
  const subtitle = [
    doctor.title ? t(DOCTOR_TITLE_LABELS[doctor.title]) : null,
    doctor.specialty?.name,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <ListRow
      isCard
      showChevron={false}
      leading={<Avatar name={doctor.fullName} uri={doctor.avatarUrl} />}
      title={doctor.fullName}
      subtitle={subtitle || undefined}
      meta={`${doctor.appointmentsCount} ${t('APPOINTMENTS_COUNT_SUFFIX')}`}
      trailing={
        <View style={styles.trailing}>
          <Badge
            label={doctor.isActive ? 'ACTIVE' : 'INACTIVE'}
            tone={doctor.isActive ? 'success' : 'neutral'}
          />
          {!!onMorePress && (
            <IconButton
              icon="ellipsisVertical"
              accessibilityLabel="MORE_ACTIONS"
              onPress={onMorePress}
            />
          )}
        </View>
      }
      onPress={onPress}
    />
  );
}
