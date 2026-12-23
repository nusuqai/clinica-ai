import { Linking, View } from 'react-native';
import { Avatar, Badge, Button, Icon, Text } from '@/components/shared/ui';
import Spacing from '@/constants/Spacing';
import { PatientHeaderCardProps } from './types';
import styles from './styles';

const toWhatsappNumber = (phone: string) => phone.replace(/[^\d]/g, '');

/** Patient identity, account state, visit counts and quick contact buttons. */
export default function PatientHeaderCard({ patient }: PatientHeaderCardProps) {
  const { phone } = patient;

  return (
    <View style={styles.card}>
      <View style={styles.identity}>
        <Avatar name={patient.fullName} size={Spacing.x14} />
        <View style={styles.identityText}>
          <Text variant="H3" autoTranslate={false} numberOfLines={2}>
            {patient.fullName}
          </Text>
          <View style={styles.badges}>
            <Badge label="ROLE_PATIENT" tone="primary" />
            <Badge
              label={patient.hasAccount ? 'ACCOUNT_ACTIVE' : 'ACCOUNT_NOT_ACTIVATED'}
              tone={patient.hasAccount ? 'success' : 'neutral'}
              icon={patient.hasAccount ? 'circleCheck' : undefined}
            />
          </View>
        </View>
      </View>

      <View style={styles.contact}>
        {!!phone && (
          <View style={styles.contactRow}>
            <Icon name="phone" size={16} color="caption" />
            <Text variant="md" autoTranslate={false} style={styles.ltr}>
              {phone}
            </Text>
          </View>
        )}
        {!!patient.email && (
          <View style={styles.contactRow}>
            <Icon name="mail" size={16} color="caption" />
            <Text variant="md" autoTranslate={false}>
              {patient.email}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text variant="H3" autoTranslate={false}>
            {String(patient.appointmentsCount)}
          </Text>
          <Text variant="xsm" color="caption">
            TOTAL_APPOINTMENTS
          </Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text variant="H3" autoTranslate={false}>
            {String(patient.treatmentRecordsCount)}
          </Text>
          <Text variant="xsm" color="caption">
            RECORDED_VISITS
          </Text>
        </View>
      </View>

      {!!phone && (
        <View style={styles.actions}>
          <Button
            title="CALL"
            size="md"
            variant="outlined"
            isFullWidth
            prefix={<Icon name="phone" size={16} color="primary" />}
            onPress={() => Linking.openURL(`tel:${phone}`)}
          />
          <Button
            title="WHATSAPP"
            size="md"
            variant="outlined"
            isFullWidth
            prefix={<Icon name="messageCircle" size={16} color="success" />}
            onPress={() => Linking.openURL(`https://wa.me/${toWhatsappNumber(phone)}`)}
          />
        </View>
      )}
    </View>
  );
}
