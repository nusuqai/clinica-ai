import { View } from 'react-native';
import { t } from 'i18next';
import { Badge, Button, Icon, IconButton, Switch, Text } from '@/components/shared/ui';
import { formatDate, formatTimeRange } from '@/utils/format';
import { CAP_TYPE_LABELS, DAY_LABELS, MODE_META, QUEUE_MODES } from '../../constants';
import { AvailabilityRuleCardProps } from './types';
import styles from './styles';

/** One weekly availability rule: day, hours, booking mode, limits and actions. */
export default function AvailabilityRuleCard({
  rule,
  serviceNames,
  canManage,
  isGenerating,
  onToggleActive,
  onGenerate,
  onMorePress,
}: AvailabilityRuleCardProps) {
  const mode = MODE_META[rule.mode];
  const isQueue = QUEUE_MODES.includes(rule.mode);

  const details: string[] = [];
  if (rule.mode === 'SLOT_BASED') {
    details.push(`${t('SCHEDULE_SLOT_DURATION')}: ${rule.slotDurationMin} ${t('MINUTES_SHORT')}`);
  }
  if (isQueue && rule.estimatedDurationMin) {
    details.push(
      `${t('SCHEDULE_ESTIMATED_DURATION')}: ${rule.estimatedDurationMin} ${t('MINUTES_SHORT')}`
    );
  }
  if (rule.capType === 'PATIENTS' && rule.dailyCap) {
    details.push(`${t(CAP_TYPE_LABELS.PATIENTS)}: ${rule.dailyCap}`);
  }
  if (rule.capType === 'MINUTES' && rule.dailyCapMinutes) {
    details.push(`${t(CAP_TYPE_LABELS.MINUTES)}: ${rule.dailyCapMinutes}`);
  }

  return (
    <View style={[styles.card, !rule.isActive && styles.cardInactive]}>
      <View style={styles.header}>
        <View style={styles.dayChip}>
          <Text variant="sm" fontFamily="font700" color="primary">
            {DAY_LABELS[rule.dayOfWeek]}
          </Text>
        </View>
        <View style={styles.headerText}>
          <Text variant="lg" fontFamily="font700" autoTranslate={false} style={styles.ltr}>
            {formatTimeRange(rule.startTime, rule.endTime)}
          </Text>
          {!!rule.branchName && (
            <Text variant="xsm" color="caption" autoTranslate={false} numberOfLines={1}>
              {rule.branchName}
            </Text>
          )}
        </View>
        {canManage && (
          <IconButton
            icon="ellipsisVertical"
            accessibilityLabel="MORE_ACTIONS"
            onPress={onMorePress}
          />
        )}
      </View>

      <View style={styles.badges}>
        <Badge label={mode.label} tone={mode.tone} />
        {rule.referralOnly && <Badge label="SCHEDULE_REFERRAL_ONLY" tone="warning" icon="link" />}
        {!rule.isActive && <Badge label="INACTIVE" tone="neutral" />}
      </View>

      <View style={styles.details}>
        {details.map((line) => (
          <Text key={line} variant="sm" color="body" autoTranslate={false}>
            {line}
          </Text>
        ))}
        <Text variant="sm" color="body" autoTranslate={false} numberOfLines={2}>
          {`${t('SCHEDULE_SERVICES')}: ${
            serviceNames.length ? serviceNames.join('، ') : t('SCHEDULE_ALL_SERVICES')
          }`}
        </Text>
        {!!rule.note && (
          <Text variant="sm" color="caption" autoTranslate={false} numberOfLines={3}>
            {rule.note}
          </Text>
        )}
        <Text variant="xsm" color="caption" autoTranslate={false}>
          {rule.generatedUntil
            ? `${t('SCHEDULE_GENERATED_UNTIL')} ${formatDate(rule.generatedUntil)}`
            : t('SCHEDULE_NOT_GENERATED')}
        </Text>
      </View>

      {canManage && (
        <View style={styles.footer}>
          <View style={styles.activeToggle}>
            <Switch value={rule.isActive} onValueChange={onToggleActive} />
            <Text variant="sm" color="body">
              {rule.isActive ? 'ACTIVE' : 'INACTIVE'}
            </Text>
          </View>
          <Button
            title="SCHEDULE_GENERATE"
            size="sm"
            variant="outlined"
            disabled={!rule.isActive}
            isLoading={isGenerating}
            prefix={<Icon name="calendarPlus" size={16} color="action" />}
            onPress={() => onGenerate()}
          />
        </View>
      )}
    </View>
  );
}
