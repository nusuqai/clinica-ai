import { View } from 'react-native';
import { t } from 'i18next';
import { Badge, Icon, IconButton, PressableScale, Text } from '@/components/shared/ui';
import { BranchCardProps } from './types';
import styles from './styles';

/** One branch: name, main/active badges, doctors, parking and working days. */
export default function BranchCard({ branch, onPress, onMore }: BranchCardProps) {
  const workingDays = branch.hours.filter((hour) => !hour.isClosed).length;

  return (
    <PressableScale
      style={styles.card}
      onPress={onPress}
      hasHaptics={false}
      pressedScale={0.985}
      accessibilityRole="button"
      accessibilityLabel={branch.name}
    >
      <View style={styles.header}>
        <View style={styles.iconChip}>
          <Icon name="building2" size={20} color="action" />
        </View>
        <View style={styles.titleBlock}>
          <Text variant="lg" fontFamily="font700" autoTranslate={false} numberOfLines={1}>
            {branch.name}
          </Text>
          <View style={styles.badges}>
            {branch.isMain && <Badge label="BRANCH_MAIN" tone="primary" icon="star" />}
            <Badge
              label={branch.isActive ? 'ACTIVE' : 'INACTIVE'}
              tone={branch.isActive ? 'success' : 'neutral'}
            />
          </View>
        </View>
        <IconButton icon="ellipsisVertical" accessibilityLabel="MORE_ACTIONS" onPress={onMore} />
      </View>

      {!!branch.address && (
        <View style={styles.metaRow}>
          <Icon name="mapPin" size={14} color="caption" />
          <Text
            variant="sm"
            color="body"
            autoTranslate={false}
            numberOfLines={2}
            style={styles.flex}
          >
            {branch.address}
          </Text>
        </View>
      )}

      <View style={styles.stats}>
        <View style={styles.metaRow}>
          <Icon name="stethoscope" size={14} color="caption" />
          <Text variant="xsm" color="caption" autoTranslate={false}>
            {`${branch.doctorCount} ${t('BRANCH_DOCTORS_SUFFIX')}`}
          </Text>
        </View>
        <View style={styles.metaRow}>
          <Icon name="calendarDays" size={14} color="caption" />
          <Text variant="xsm" color="caption" autoTranslate={false}>
            {`${workingDays} ${t('BRANCH_WORKING_DAYS_SUFFIX')}`}
          </Text>
        </View>
        {branch.hasParking && (
          <View style={styles.metaRow}>
            <Icon name="circleCheck" size={14} color="success" />
            <Text variant="xsm" color="caption">
              BRANCH_HAS_PARKING
            </Text>
          </View>
        )}
      </View>
    </PressableScale>
  );
}
