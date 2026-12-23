import { View } from 'react-native';
import { t } from 'i18next';
import { Avatar, Badge, InfoRow, Text } from '@/components/shared/ui';
import Spacing from '@/constants/Spacing';
import { formatNumber } from '@/utils/format';
import { DOCTOR_TITLE_LABELS } from '../../constants';
import { DoctorHeaderCardProps } from './types';
import styles from './styles';

/** Doctor identity, status, experience, bookings and booking flags. */
export default function DoctorHeaderCard({ doctor }: DoctorHeaderCardProps) {
  const subtitle = [
    doctor.title ? t(DOCTOR_TITLE_LABELS[doctor.title]) : null,
    doctor.specialty?.name,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={styles.card}>
      <View style={styles.identity}>
        <Avatar name={doctor.fullName} uri={doctor.avatarUrl} size={Spacing.x14} />
        <View style={styles.identityText}>
          <Text variant="H3" autoTranslate={false} numberOfLines={2}>
            {doctor.fullName}
          </Text>
          {!!subtitle && (
            <Text variant="sm" color="body" autoTranslate={false} numberOfLines={1}>
              {subtitle}
            </Text>
          )}
          <View style={styles.badges}>
            <Badge
              label={doctor.isActive ? 'ACTIVE' : 'INACTIVE'}
              tone={doctor.isActive ? 'success' : 'neutral'}
            />
            <Badge
              label={doctor.acceptsChildren ? 'DOCTORS_ACCEPTS_CHILDREN' : 'DOCTORS_NO_CHILDREN'}
              tone={doctor.acceptsChildren ? 'info' : 'neutral'}
            />
            {doctor.requiresAdvanceBooking && (
              <Badge label="DOCTORS_ADVANCE_BOOKING" tone="warning" icon="calendarCheck" />
            )}
          </View>
        </View>
      </View>

      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text variant="H3" autoTranslate={false}>
            {doctor.yearsOfExperience !== null ? formatNumber(doctor.yearsOfExperience) : '—'}
          </Text>
          <Text variant="xsm" color="caption">
            DOCTORS_YEARS_OF_EXPERIENCE_SHORT
          </Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text variant="H3" autoTranslate={false}>
            {formatNumber(doctor.appointmentsCount)}
          </Text>
          <Text variant="xsm" color="caption">
            DOCTORS_APPOINTMENTS_TOTAL
          </Text>
        </View>
      </View>

      {(!!doctor.qualifications || !!doctor.expertiseAreas) && (
        <View style={styles.details}>
          {!!doctor.qualifications && (
            <InfoRow
              label="DOCTORS_QUALIFICATIONS"
              value={doctor.qualifications}
              icon="bookOpen"
              isStacked
            />
          )}
          {!!doctor.expertiseAreas && (
            <InfoRow
              label="DOCTORS_EXPERTISE_AREAS"
              value={doctor.expertiseAreas}
              icon="sparkles"
              isStacked
            />
          )}
        </View>
      )}
    </View>
  );
}
