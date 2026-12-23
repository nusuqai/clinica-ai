import { View } from 'react-native';
import { Badge, Button, Icon, Text } from '@/components/shared/ui';
import { OPERATION_STATUS_META } from '@/constants/StatusMeta';
import { OperationSummaryCardProps } from './types';
import styles from './styles';

/** Case header: name, status, source, patient / conversation links, request note, cancel reason. */
export default function OperationSummaryCard({
  operation,
  onOpenPatient,
  onOpenConversation,
}: OperationSummaryCardProps) {
  const status = OPERATION_STATUS_META[operation.status];

  return (
    <View style={styles.card}>
      <View style={styles.badges}>
        <Badge label={status.label} tone={status.tone} size="md" />
        <Badge
          label={operation.source === 'PATIENT_AI' ? 'OPS_SOURCE_PATIENT_AI' : 'OPS_SOURCE_STAFF'}
          tone={operation.source === 'PATIENT_AI' ? 'info' : 'neutral'}
          icon={operation.source === 'PATIENT_AI' ? 'bot' : 'user'}
        />
      </View>
      <Text variant="H3" autoTranslate={false}>
        {operation.name}
      </Text>
      <View style={styles.patientRow}>
        <Icon name="user" size={16} color="caption" />
        <Text variant="md" color="body" autoTranslate={false}>
          {operation.patient.fullName}
        </Text>
      </View>

      <View style={styles.links}>
        <Button
          title="OPS_OPEN_PATIENT"
          variant="outlined"
          size="sm"
          isFullWidth
          prefix={<Icon name="user" size={16} color="primary" />}
          onPress={() => onOpenPatient()}
        />
        {!!onOpenConversation && (
          <Button
            title="OPS_OPEN_CONVERSATION"
            variant="outlined"
            size="sm"
            isFullWidth
            prefix={<Icon name="messageSquare" size={16} color="primary" />}
            onPress={() => onOpenConversation()}
          />
        )}
      </View>

      {!!operation.requestNote && (
        <View style={[styles.notice, styles.noticeInfo]}>
          <Icon name="messageCircle" size={16} color="info" />
          <View style={styles.flex}>
            <Text variant="xsm" color="info">
              OPS_REQUEST_NOTE
            </Text>
            <Text variant="sm" color="heading" autoTranslate={false}>
              {operation.requestNote}
            </Text>
          </View>
        </View>
      )}
      {operation.status === 'CANCELLED' && !!operation.cancelReason && (
        <View style={[styles.notice, styles.noticeDanger]}>
          <Icon name="circleX" size={16} color="danger" />
          <View style={styles.flex}>
            <Text variant="xsm" color="danger">
              OPS_CANCEL_REASON
            </Text>
            <Text variant="sm" color="heading" autoTranslate={false}>
              {operation.cancelReason}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}
