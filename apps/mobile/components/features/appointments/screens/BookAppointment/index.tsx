import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { t } from 'i18next';
import { useGetDoctorOptionsQuery } from '@/apis/services/lookups';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { Button, Icon, Text } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import BookingDoctorStep from '../../components/BookingDoctorStep';
import BookingPatientStep from '../../components/BookingPatientStep';
import BookingServicesStep from '../../components/BookingServicesStep';
import BookingTimeStep from '../../components/BookingTimeStep';
import StepIndicator from '../../components/StepIndicator';
import useBookingFlow, { BOOKING_STEPS } from '../../hooks/useBookingFlow';
import styles from './styles';

/** Book an appointment for a patient (`/appointments/new?patientId=`). */
export default function BookAppointment() {
  const { patientId } = useLocalSearchParams<{ patientId?: string }>();
  const flow = useBookingFlow({ initialPatientId: patientId });
  const { values, step } = flow;
  const doctors = useGetDoctorOptionsQuery({ activeOnly: true }, { skip: step < 3 });
  const doctor = doctors.data?.find((option) => option.id === values.doctorId);
  const patientName =
    values.patientMode === 'NEW' ? values.newPatientName.trim() : values.patient?.fullName;

  return (
    <ScreenWrapper variant="main" isScrollable>
      <StepIndicator steps={BOOKING_STEPS} current={step} />

      {flow.isLastStep && (
        <View style={styles.summary}>
          {!!patientName && (
            <View style={styles.summaryRow}>
              <Icon name="user" size={14} color="caption" />
              <Text variant="sm" color="body" autoTranslate={false}>
                {patientName}
              </Text>
            </View>
          )}
          {!!doctor && (
            <View style={styles.summaryRow}>
              <Icon name="stethoscope" size={14} color="caption" />
              <Text variant="sm" color="body" autoTranslate={false}>
                {doctor.fullName}
              </Text>
            </View>
          )}
          <View style={styles.summaryRow}>
            <Icon name="clipboardList" size={14} color="caption" />
            <Text variant="sm" color="body" autoTranslate={false}>
              {t('APPT_SERVICES_COUNT', { count: values.items.length })}
            </Text>
          </View>
        </View>
      )}

      <SectionCard title={BOOKING_STEPS[step]}>
        {step === 0 && (
          <BookingPatientStep control={flow.control} values={values} setValue={flow.setValue} />
        )}
        {step === 1 && (
          <BookingDoctorStep values={values} branches={flow.branches} setValue={flow.setValue} />
        )}
        {step === 2 && <BookingServicesStep values={values} setValue={flow.setValue} />}
        {step === 3 && (
          <BookingTimeStep
            control={flow.control}
            values={values}
            setValue={flow.setValue}
            days={flow.days}
            day={flow.day}
          />
        )}
      </SectionCard>

      <View style={styles.footer}>
        {step > 0 && <Button title="BACK" variant="outlined" onPress={flow.back} />}
        <View style={styles.footerMain}>
          <Button
            title={flow.isLastStep ? 'APPT_CONFIRM_BOOKING' : 'NEXT'}
            isFullWidth
            disabled={!flow.canContinue}
            isLoading={flow.isSubmitting}
            onPress={() => flow.next()}
          />
        </View>
      </View>
    </ScreenWrapper>
  );
}
