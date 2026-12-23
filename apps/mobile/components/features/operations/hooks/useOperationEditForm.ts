import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { OperationDetail } from '@/apis/services/operations/types';
import { useUpdateOperationMutation } from '@/apis/services/operations';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { OperationPlaceType } from '../constants';

export interface OperationEditFormValues {
  name: string;
  serviceId: string;
  doctorId: string;
  placeType: OperationPlaceType;
  branchId: string;
  hospitalName: string;
  durationMin: string;
  anesthesia: string;
  price: string;
  coordinatorId: string;
  consentSigned: boolean;
  blockSchedule: boolean;
  notes: string;
}

/** "تعديل البيانات" of a case. */
export default function useOperationEditForm({ operation }: { operation?: OperationDetail }) {
  const router = useRouter();
  const [updateOperation, { isLoading }] = useUpdateOperationMutation();
  const form = useForm<OperationEditFormValues>({
    defaultValues: {
      name: '',
      serviceId: '',
      doctorId: '',
      placeType: 'BRANCH',
      branchId: '',
      hospitalName: '',
      durationMin: '',
      anesthesia: '',
      price: '',
      coordinatorId: '',
      consentSigned: false,
      blockSchedule: false,
      notes: '',
    },
  });

  useEffect(() => {
    if (!operation) return;
    form.reset({
      name: operation.name,
      serviceId: operation.serviceId ?? '',
      doctorId: operation.doctorId ?? '',
      placeType: operation.hospitalName ? 'HOSPITAL' : 'BRANCH',
      branchId: operation.branchId ?? '',
      hospitalName: operation.hospitalName ?? '',
      durationMin: operation.durationMin ? String(operation.durationMin) : '',
      anesthesia: operation.anesthesia ?? '',
      price: operation.price ?? '',
      coordinatorId: operation.coordinatorId ?? '',
      consentSigned: operation.consentSigned,
      blockSchedule: operation.blockSchedule,
      notes: operation.notes ?? '',
    });
  }, [operation, form]);

  const submit = form.handleSubmit(async (values) => {
    if (!operation) return;
    const isHospital = values.placeType === 'HOSPITAL';
    try {
      await updateOperation({
        id: operation.id,
        body: {
          name: values.name.trim(),
          serviceId: values.serviceId || null,
          doctorId: values.doctorId || null,
          branchId: !isHospital ? values.branchId || null : null,
          hospitalName: isHospital ? values.hospitalName.trim() : null,
          durationMin: values.durationMin ? Number(values.durationMin) : null,
          anesthesia: values.anesthesia.trim() || null,
          price: values.price.trim() || null,
          coordinatorId: values.coordinatorId || null,
          consentSigned: values.consentSigned,
          blockSchedule: values.blockSchedule,
          notes: values.notes.trim() || null,
        },
      }).unwrap();
      showSuccessMsg({ msg: t('SAVED_SUCCESSFULLY') });
      router.back();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  return { control: form.control, submit, isSubmitting: isLoading };
}
