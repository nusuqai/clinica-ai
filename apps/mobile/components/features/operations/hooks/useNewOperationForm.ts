import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'expo-router';
import { CreateOperationBody, OperationPatient } from '@/apis/services/operations/types';
import { useCreateOperationMutation } from '@/apis/services/operations';
import { OTHER_SERVICE, OperationPlaceType } from '../constants';

export interface NewOperationFormValues {
  patient: OperationPatient | null;
  /** Service id, `OTHER_SERVICE`, or '' while not chosen. */
  serviceChoice: string;
  name: string;
  doctorId: string;
  placeType: OperationPlaceType;
  branchId: string;
  hospitalName: string;
  price: string;
  notes: string;
}

/** "عملية جديدة": optional patient prefill from the patient file. */
export default function useNewOperationForm({ patient }: { patient?: OperationPatient }) {
  const router = useRouter();
  const [createOperation, { isLoading }] = useCreateOperationMutation();
  const form = useForm<NewOperationFormValues>({
    defaultValues: {
      patient: null,
      serviceChoice: '',
      name: '',
      doctorId: '',
      placeType: 'BRANCH',
      branchId: '',
      hospitalName: '',
      price: '',
      notes: '',
    },
  });

  useEffect(() => {
    if (patient) form.setValue('patient', patient);
  }, [patient, form]);

  const submit = form.handleSubmit(async (values) => {
    if (!values.patient) return;
    const isOther = values.serviceChoice === OTHER_SERVICE;
    const isHospital = values.placeType === 'HOSPITAL';
    const body: CreateOperationBody = {
      patientId: values.patient.id,
      serviceId: !isOther && values.serviceChoice ? values.serviceChoice : undefined,
      name: isOther ? values.name.trim() : undefined,
      doctorId: values.doctorId || undefined,
      branchId: !isHospital && values.branchId ? values.branchId : undefined,
      hospitalName: isHospital ? values.hospitalName.trim() : undefined,
      price: values.price.trim() || undefined,
      notes: values.notes.trim() || undefined,
    };
    try {
      const operation = await createOperation(body).unwrap();
      router.replace({ pathname: '/operations/[id]', params: { id: operation.id } });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  return { control: form.control, setValue: form.setValue, submit, isSubmitting: isLoading };
}
