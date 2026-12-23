import { Linking, TouchableOpacity, View } from 'react-native';
import { t } from 'i18next';
import { Badge, Icon, IconButton, Text } from '@/components/shared/ui';
import { formatDate, formatDayDate, formatMoney } from '@/utils/format';
import { PROCEDURE_KIND_LABELS } from '../../constants';
import { TreatmentRecordCardProps } from './types';
import styles from './styles';

interface FieldProps {
  label: string;
  value: string | null;
}

function Field({ label, value }: FieldProps) {
  if (!value) return null;
  return (
    <View style={styles.field}>
      <Text variant="xsm" color="caption">
        {label}
      </Text>
      <Text variant="md" color="body" autoTranslate={false}>
        {value}
      </Text>
    </View>
  );
}

/** One treatment record: complaint, diagnosis, notes, procedures, prescriptions, files. */
export default function TreatmentRecordCard({
  record,
  onEdit,
  isDateHidden = false,
}: TreatmentRecordCardProps) {
  const isEmpty =
    !record.chiefComplaint &&
    !record.diagnosis &&
    !record.clinicalNotes &&
    !record.procedures.length &&
    !record.prescriptions.length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          {!isDateHidden && (
            <Text variant="md" fontFamily="font700" autoTranslate={false}>
              {formatDayDate(record.visitDate)}
            </Text>
          )}
          <Text variant="sm" color="caption" autoTranslate={false}>
            {record.revisionsCount > 0
              ? `${record.doctorName} · ${t('MED_REVISIONS', { count: record.revisionsCount })}`
              : record.doctorName}
          </Text>
        </View>
        {!!onEdit && <IconButton icon="pencil" accessibilityLabel="EDIT" onPress={onEdit} />}
      </View>

      <Field label="MED_CHIEF_COMPLAINT" value={record.chiefComplaint} />
      <Field label="MED_DIAGNOSIS" value={record.diagnosis} />
      <Field label="MED_CLINICAL_NOTES" value={record.clinicalNotes} />
      {isEmpty && (
        <Text variant="sm" color="caption">
          MED_RECORD_EMPTY
        </Text>
      )}

      {record.procedures.length > 0 && (
        <View style={styles.group}>
          <Text variant="xsm" color="caption">
            MED_PROCEDURES
          </Text>
          {record.procedures.map((procedure) => (
            <View key={procedure.id} style={styles.line}>
              <View style={styles.lineTop}>
                <Badge label={PROCEDURE_KIND_LABELS[procedure.kind]} tone="neutral" />
                <Text variant="md" autoTranslate={false} style={styles.lineTitle}>
                  {procedure.name}
                </Text>
                {!!procedure.cost && (
                  <Text variant="sm" fontFamily="font600" autoTranslate={false}>
                    {formatMoney(procedure.cost)}
                  </Text>
                )}
              </View>
              {!!procedure.note && (
                <Text variant="sm" color="caption" autoTranslate={false}>
                  {procedure.note}
                </Text>
              )}
            </View>
          ))}
        </View>
      )}

      {record.prescriptions.length > 0 && (
        <View style={styles.group}>
          <Text variant="xsm" color="caption">
            MED_PRESCRIPTIONS
          </Text>
          {record.prescriptions.map((prescription) => {
            const details = [
              prescription.dose,
              prescription.frequency,
              prescription.durationDays
                ? t('MED_DURATION_DAYS', { count: prescription.durationDays })
                : null,
            ]
              .filter(Boolean)
              .join(' · ');
            return (
              <View key={prescription.id} style={styles.line}>
                <View style={styles.lineTop}>
                  <Icon name="syringe" size={14} color="caption" />
                  <Text
                    variant="md"
                    fontFamily="font600"
                    autoTranslate={false}
                    style={styles.lineTitle}
                  >
                    {prescription.drugName}
                  </Text>
                </View>
                {!!details && (
                  <Text variant="sm" color="body" autoTranslate={false}>
                    {details}
                  </Text>
                )}
                {!!prescription.instructions && (
                  <Text variant="sm" color="caption" autoTranslate={false}>
                    {prescription.instructions}
                  </Text>
                )}
              </View>
            );
          })}
        </View>
      )}

      {!!record.followUpDate && (
        <View style={styles.followUp}>
          <Icon name="calendarCheck" size={14} color="info" />
          <Text variant="sm" color="info" autoTranslate={false}>
            {`${t('MED_FOLLOW_UP')}: ${formatDate(record.followUpDate)}`}
          </Text>
        </View>
      )}

      {record.attachments.length > 0 && (
        <View style={styles.group}>
          <Text variant="xsm" color="caption">
            MED_ATTACHMENTS
          </Text>
          {record.attachments.map((attachment) => (
            <TouchableOpacity
              key={attachment.id}
              style={styles.attachment}
              onPress={() => Linking.openURL(attachment.url).catch(() => undefined)}
              accessibilityRole="link"
              accessibilityLabel={attachment.fileName}
            >
              <Icon
                name={attachment.kind === 'image' ? 'image' : 'paperclip'}
                size={16}
                color="action"
              />
              <Text
                variant="sm"
                color="primary"
                numberOfLines={1}
                autoTranslate={false}
                style={styles.attachmentName}
              >
                {attachment.fileName}
              </Text>
              <Icon name="externalLink" size={14} color="caption" />
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}
