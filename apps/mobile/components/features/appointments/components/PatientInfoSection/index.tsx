import { Linking, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Avatar, Button, Icon, IconButton, Text } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import GLOBAL_STYLES from '@/constants/GlobalStyles';
import { PatientInfoSectionProps } from './types';
import styles from './styles';

/** The patient: name, phone with a call button, and the link to their file. */
export default function PatientInfoSection({ patient, canOpenFile }: PatientInfoSectionProps) {
  const router = useRouter();

  return (
    <SectionCard title="PATIENT">
      <View style={styles.row}>
        <Avatar name={patient.fullName} />
        <View style={styles.body}>
          <Text variant="lg" autoTranslate={false} numberOfLines={1}>
            {patient.fullName}
          </Text>
          {!!patient.phone && (
            <Text variant="sm" color="body" autoTranslate={false} style={styles.phone}>
              {patient.phone}
            </Text>
          )}
        </View>
        {!!patient.phone && (
          <IconButton
            icon="phone"
            accessibilityLabel="CALL"
            onPress={() => Linking.openURL(`tel:${patient.phone}`).catch(() => undefined)}
          />
        )}
      </View>
      {canOpenFile && (
        <View style={styles.link}>
          <Button
            variant="link"
            size="sm"
            title="APPT_OPEN_PATIENT_FILE"
            suffix={
              <View style={GLOBAL_STYLES.flipInArabic}>
                <Icon name="chevronRight" size={16} color="action" />
              </View>
            }
            onPress={() => router.push({ pathname: '/patients/[id]', params: { id: patient.id } })}
          />
        </View>
      )}
    </SectionCard>
  );
}
