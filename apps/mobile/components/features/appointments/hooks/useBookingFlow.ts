import { useCallback, useEffect, useMemo, useState } from 'react';
import { Control, useForm, useWatch } from 'react-hook-form';
import { usePreventRemove, useRouter } from 'expo-router';
import dayjs from 'dayjs';
import { t } from 'i18next';
import { AvailableDay, DayAvailability } from '@/apis/services/appointments/types';
import { ID } from '@/apis/@types/common';
import { BranchOption } from '@/apis/services/lookups/types';
import { PatientOption } from '@/apis/services/patients/types';
import {
  useCreateAppointmentMutation,
  useGetAvailableDaysQuery,
  useGetDayAvailabilityQuery,
} from '@/apis/services/appointments';
import { useGetBranchOptionsQuery } from '@/apis/services/lookups';
import { useGetPatientQuery } from '@/apis/services/patients';
import showSuccessMsg from '@/utils/showSuccessMsg';

export type PatientMode = 'EXISTING' | 'NEW';

export interface BookingServiceLine {
  serviceId: ID;
  quantity: number;
}

export interface BookingFormValues {
  patientMode: PatientMode;
  patient: PatientOption | null;
  newPatientName: string;
  newPatientPhone: string;
  doctorId: ID | null;
  branchId: ID | null;
  items: BookingServiceLine[];
  /** "YYYY-MM-DD". */
  date: string | null;
  slotId: ID | null;
  /** DAY_ONLY optional time ("HH:mm"). */
  scheduledTime: string | null;
  patientNotes: string;
}

export const BOOKING_STEPS = [
  'APPT_STEP_PATIENT',
  'APPT_STEP_DOCTOR',
  'APPT_STEP_SERVICES',
  'APPT_STEP_TIME',
] as const;

/** How far ahead the day strip looks. */
const DAYS_AHEAD = 30;

interface QueryStatus<T> {
  data: T | undefined;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  refetch: () => void;
}

interface UseBookingFlowReturn {
  control: Control<BookingFormValues>;
  values: BookingFormValues;
  step: number;
  isLastStep: boolean;
  canContinue: boolean;
  branches: BranchOption[];
  days: QueryStatus<AvailableDay[]>;
  day: QueryStatus<DayAvailability>;
  setValue: <K extends keyof BookingFormValues>(name: K, value: BookingFormValues[K]) => void;
  next: () => Promise<void>;
  back: () => void;
  isSubmitting: boolean;
}

const DEFAULT_VALUES: BookingFormValues = {
  patientMode: 'EXISTING',
  patient: null,
  newPatientName: '',
  newPatientPhone: '',
  doctorId: null,
  branchId: null,
  items: [],
  date: null,
  slotId: null,
  scheduledTime: null,
  patientNotes: '',
};

/**
 * Book an appointment in four steps (patient → doctor → services → time).
 * The header/hardware back goes to the previous step instead of leaving.
 */
export default function useBookingFlow({
  initialPatientId,
}: {
  initialPatientId?: ID;
}): UseBookingFlowReturn {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [isLeaving, setIsLeaving] = useState(false);
  const [createAppointment, { isLoading: isSubmitting }] = useCreateAppointmentMutation();

  const form = useForm<BookingFormValues>({ defaultValues: DEFAULT_VALUES });
  const watched = useWatch({ control: form.control });
  const values = useMemo(() => ({ ...DEFAULT_VALUES, ...watched }) as BookingFormValues, [watched]);

  const patientQuery = useGetPatientQuery(initialPatientId ?? '', { skip: !initialPatientId });
  const branchesQuery = useGetBranchOptionsQuery();
  const branches = useMemo(() => branchesQuery.data ?? [], [branchesQuery.data]);
  const needsBranch = branches.length > 1;

  const serviceIds = values.items.map((item) => item.serviceId);
  const availabilityBase = {
    doctorId: values.doctorId ?? '',
    branchId: values.branchId ?? undefined,
    serviceIds,
  };
  const isTimeStep = step === BOOKING_STEPS.length - 1;
  const daysQuery = useGetAvailableDaysQuery(
    {
      ...availabilityBase,
      from: dayjs().format('YYYY-MM-DD'),
      to: dayjs().add(DAYS_AHEAD, 'day').format('YYYY-MM-DD'),
    },
    { skip: !isTimeStep || !values.doctorId }
  );
  const dayQuery = useGetDayAvailabilityQuery(
    { ...availabilityBase, date: values.date ?? '' },
    { skip: !isTimeStep || !values.doctorId || !values.date }
  );

  const setValue = useCallback(
    <K extends keyof BookingFormValues>(name: K, value: BookingFormValues[K]) => {
      // react-hook-form's generic path typing doesn't narrow keyed setters.
      form.setValue(name as never, value as never, { shouldValidate: false });
    },
    [form]
  );

  // Prefill the patient when opened from a patient file.
  useEffect(() => {
    const patient = patientQuery.data;
    if (patient && !form.getValues('patient')) {
      form.setValue('patient', {
        id: patient.id,
        fullName: patient.fullName,
        phone: patient.phone,
      });
    }
  }, [patientQuery.data, form]);

  // A single-branch clinic books in its only branch.
  useEffect(() => {
    if (branches.length === 1 && !form.getValues('branchId')) {
      form.setValue('branchId', branches[0].id);
    }
  }, [branches, form]);

  // Header back / Android back: previous step first.
  const disablePrevention = usePreventRemove(step > 0 && !isLeaving, () =>
    setStep((current) => Math.max(0, current - 1))
  );

  const day = dayQuery.currentData;
  const canContinue = (() => {
    switch (step) {
      case 0:
        return values.patientMode === 'EXISTING' ? !!values.patient : true;
      case 1:
        return !!values.doctorId && (!needsBranch || !!values.branchId);
      case 2:
        return values.items.length > 0;
      default:
        return (
          !!values.date &&
          !!day &&
          day.isAvailable &&
          (day.mode !== 'SLOT_BASED' || !!values.slotId)
        );
    }
  })();

  const submit = form.handleSubmit(async (formValues) => {
    if (!formValues.doctorId || !formValues.date) return;
    try {
      const appointment = await createAppointment({
        patientId: formValues.patientMode === 'EXISTING' ? formValues.patient?.id : undefined,
        newPatient:
          formValues.patientMode === 'NEW'
            ? {
                fullName: formValues.newPatientName.trim(),
                phone: formValues.newPatientPhone.trim(),
              }
            : undefined,
        doctorId: formValues.doctorId,
        branchId: formValues.branchId ?? undefined,
        date: formValues.date,
        slotId: day?.mode === 'SLOT_BASED' ? (formValues.slotId ?? undefined) : undefined,
        ruleId: day?.ruleId ?? undefined,
        scheduledTime:
          day?.mode === 'DAY_ONLY' ? (formValues.scheduledTime ?? undefined) : undefined,
        items: formValues.items.map((item) => ({
          serviceId: item.serviceId,
          quantity: item.quantity,
        })),
        patientNotes: formValues.patientNotes.trim() || undefined,
      }).unwrap();
      showSuccessMsg({ msg: t('APPT_BOOKED') });
      setIsLeaving(true);
      disablePrevention();
      router.replace({ pathname: '/appointments/[id]', params: { id: appointment.id } });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  const next = async () => {
    if (step === 0 && values.patientMode === 'NEW') {
      const isValid = await form.trigger(['newPatientName', 'newPatientPhone']);
      if (!isValid) return;
    }
    if (!canContinue) return;
    if (step === BOOKING_STEPS.length - 1) {
      await submit();
      return;
    }
    setStep((current) => current + 1);
  };

  const back = () => setStep((current) => Math.max(0, current - 1));

  return {
    control: form.control,
    values,
    step,
    isLastStep: step === BOOKING_STEPS.length - 1,
    canContinue,
    branches,
    days: {
      data: daysQuery.data,
      isLoading: daysQuery.isLoading,
      isFetching: daysQuery.isFetching,
      isError: daysQuery.isError,
      refetch: () => void daysQuery.refetch(),
    },
    day: {
      data: dayQuery.currentData,
      isLoading: dayQuery.isLoading,
      isFetching: dayQuery.isFetching,
      isError: dayQuery.isError,
      refetch: () => void dayQuery.refetch(),
    },
    setValue,
    next,
    back,
    isSubmitting,
  };
}
