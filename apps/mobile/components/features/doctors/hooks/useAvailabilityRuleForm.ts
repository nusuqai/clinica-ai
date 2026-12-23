import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { AvailabilityMode, DayOfWeek, ID, QueueCapType } from '@/apis/@types/common';
import { AvailabilityRule, AvailabilityRuleBody } from '@/apis/services/doctors/types';
import {
  useCreateAvailabilityRuleMutation,
  useUpdateAvailabilityRuleMutation,
} from '@/apis/services/doctors';
import showSuccessMsg from '@/utils/showSuccessMsg';

export interface AvailabilityRuleFormValues {
  branchId: ID | '';
  dayOfWeek: DayOfWeek;
  startTime: string | null;
  endTime: string | null;
  mode: AvailabilityMode;
  slotDurationMin: string;
  estimatedDurationMin: string;
  capType: QueueCapType;
  dailyCap: string;
  dailyCapMinutes: string;
  referralOnly: boolean;
  note: string;
  serviceIds: ID[];
}

const DEFAULT_VALUES: AvailabilityRuleFormValues = {
  branchId: '',
  dayOfWeek: 'SAT',
  startTime: null,
  endTime: null,
  mode: 'SLOT_BASED',
  slotDurationMin: '30',
  estimatedDurationMin: '15',
  capType: 'NONE',
  dailyCap: '',
  dailyCapMinutes: '',
  referralOnly: false,
  note: '',
  serviceIds: [],
};

const toInt = (value: string) => {
  const number = parseInt(value, 10);
  return Number.isNaN(number) ? null : number;
};

const toBody = (values: AvailabilityRuleFormValues): AvailabilityRuleBody => {
  const isQueue = values.mode === 'ORDER_BASED' || values.mode === 'ARRIVAL_BASED';
  const dayOnlyCap = values.mode === 'DAY_ONLY' ? toInt(values.dailyCap) : null;
  const capType: QueueCapType = isQueue
    ? values.capType
    : values.mode === 'DAY_ONLY' && dayOnlyCap
      ? 'PATIENTS'
      : 'NONE';

  return {
    branchId: values.branchId || null,
    dayOfWeek: values.dayOfWeek,
    startTime: values.startTime ?? '',
    endTime: values.endTime ?? '',
    mode: values.mode,
    slotDurationMin: values.mode === 'SLOT_BASED' ? toInt(values.slotDurationMin) : null,
    estimatedDurationMin: isQueue ? toInt(values.estimatedDurationMin) : null,
    capType,
    dailyCap: capType === 'PATIENTS' ? toInt(values.dailyCap) : null,
    dailyCapMinutes: capType === 'MINUTES' ? toInt(values.dailyCapMinutes) : null,
    referralOnly: values.referralOnly,
    note: values.note.trim() || null,
    serviceIds: values.serviceIds,
  };
};

interface UseAvailabilityRuleFormParams {
  doctorId: ID;
  /** Edit mode when set. */
  rule?: AvailabilityRule;
}

/** Add / edit one weekly availability rule of a doctor. */
export default function useAvailabilityRuleForm({ doctorId, rule }: UseAvailabilityRuleFormParams) {
  const router = useRouter();
  const [createRule, { isLoading: isCreating }] = useCreateAvailabilityRuleMutation();
  const [updateRule, { isLoading: isUpdating }] = useUpdateAvailabilityRuleMutation();

  const form = useForm<AvailabilityRuleFormValues>({ defaultValues: DEFAULT_VALUES });
  const mode = useWatch({ control: form.control, name: 'mode' });
  const capType = useWatch({ control: form.control, name: 'capType' });

  useEffect(() => {
    if (!rule) return;
    form.reset({
      branchId: rule.branchId ?? '',
      dayOfWeek: rule.dayOfWeek,
      startTime: rule.startTime,
      endTime: rule.endTime,
      mode: rule.mode,
      slotDurationMin: String(rule.slotDurationMin || DEFAULT_VALUES.slotDurationMin),
      estimatedDurationMin: String(
        rule.estimatedDurationMin ?? DEFAULT_VALUES.estimatedDurationMin
      ),
      capType: rule.capType,
      dailyCap: rule.dailyCap !== null ? String(rule.dailyCap) : '',
      dailyCapMinutes: rule.dailyCapMinutes !== null ? String(rule.dailyCapMinutes) : '',
      referralOnly: rule.referralOnly,
      note: rule.note ?? '',
      serviceIds: rule.serviceIds,
    });
  }, [rule, form]);

  const submit = form.handleSubmit(async (values) => {
    try {
      const body = toBody(values);
      if (rule) {
        await updateRule({ id: rule.id, body }).unwrap();
        showSuccessMsg({ msg: t('SCHEDULE_RULE_UPDATED') });
      } else {
        await createRule({ doctorId, body }).unwrap();
        showSuccessMsg({ msg: t('SCHEDULE_RULE_CREATED') });
      }
      router.back();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  /** End time must be after the start time ("HH:mm" strings compare correctly). */
  const validateEndTime = (endTime: string | null) => {
    const startTime = form.getValues('startTime');
    if (!endTime) return 'FIELD_REQUIRED';
    if (startTime && endTime <= startTime) return 'SCHEDULE_END_AFTER_START';
    return true;
  };

  return {
    control: form.control,
    mode,
    capType,
    submit,
    validateEndTime,
    isSubmitting: isCreating || isUpdating,
  };
}
