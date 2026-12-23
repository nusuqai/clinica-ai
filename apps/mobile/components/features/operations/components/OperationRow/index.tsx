import { View } from 'react-native';
import { t } from 'i18next';
import { Badge, Icon, PressableScale, ProgressLine, Text } from '@/components/shared/ui';
import { OPERATION_STATUS_META } from '@/constants/StatusMeta';
import { formatMoney } from '@/utils/format';
import { getPlaceLabel, getRemaining, getScheduleLabel } from '../../utils';
import { OperationRowProps } from './types';
import styles, { PROGRESS_COLORS } from './styles';

/** One surgery case: name, patient, surgeon, when/where, checklist progress, remaining amount. */
export default function OperationRow({ operation, onPress, isCompact = false }: OperationRowProps) {
  const status = OPERATION_STATUS_META[operation.status];
  const place = getPlaceLabel(operation);
  const remaining = getRemaining(operation.price, operation.paidTotal);

  return (
    <PressableScale
      style={[styles.row, !isCompact && styles.card]}
      onPress={onPress}
      hasHaptics={false}
      pressedScale={0.985}
      accessibilityRole="button"
      accessibilityLabel={`${operation.name} - ${operation.patient.fullName}`}
    >
      <View style={styles.header}>
        <Text
          variant="lg"
          fontFamily="font700"
          autoTranslate={false}
          numberOfLines={1}
          style={styles.flex}
        >
          {operation.name}
        </Text>
        <Badge label={status.label} tone={status.tone} />
      </View>

      {!isCompact && (
        <View style={styles.metaRow}>
          <Icon name="user" size={14} color="caption" />
          <Text
            variant="sm"
            color="body"
            autoTranslate={false}
            numberOfLines={1}
            style={styles.flex}
          >
            {operation.patient.fullName}
          </Text>
        </View>
      )}
      {!!operation.doctorName && (
        <View style={styles.metaRow}>
          <Icon name="stethoscope" size={14} color="caption" />
          <Text
            variant="sm"
            color="body"
            autoTranslate={false}
            numberOfLines={1}
            style={styles.flex}
          >
            {operation.doctorName}
          </Text>
        </View>
      )}
      <View style={styles.metaRow}>
        <Icon name="calendarDays" size={14} color="caption" />
        <Text
          variant="xsm"
          color="caption"
          autoTranslate={false}
          numberOfLines={1}
          style={styles.flex}
        >
          {place
            ? `${getScheduleLabel(operation.scheduledDate, operation.startTime)} · ${place}`
            : getScheduleLabel(operation.scheduledDate, operation.startTime)}
        </Text>
      </View>

      {!isCompact && (operation.checklistTotal > 0 || remaining !== null) && (
        <View style={styles.footer}>
          {operation.checklistTotal > 0 && (
            <View style={styles.progress}>
              <View style={styles.progressBar}>
                <ProgressLine
                  total={operation.checklistTotal}
                  progress={operation.checklistDone}
                  progressColor={PROGRESS_COLORS.track}
                  fillColor={PROGRESS_COLORS.fill}
                  customHeight={6}
                />
              </View>
              <Text variant="xsm" color="caption" autoTranslate={false}>
                {`${operation.checklistDone}/${operation.checklistTotal}`}
              </Text>
            </View>
          )}
          {remaining !== null && (
            <Text
              variant="xsm"
              fontFamily="font700"
              color={remaining > 0 ? 'warning' : 'success'}
              autoTranslate={false}
            >
              {remaining > 0
                ? `${t('OPS_REMAINING')}: ${formatMoney(remaining)}`
                : t('OPS_FULLY_PAID')}
            </Text>
          )}
        </View>
      )}
    </PressableScale>
  );
}
