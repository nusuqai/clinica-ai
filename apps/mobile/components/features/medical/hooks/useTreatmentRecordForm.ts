import { useEffect } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { useRouter } from 'expo-router';
import dayjs from 'dayjs';
import { t } from 'i18next';
import { ID, ProcedureKind } from '@/apis/@types/common';
import { TreatmentRecord, TreatmentRecordBody } from '@/apis/services/medical/types';
import {
  useCreateTreatmentRecordMutation,
  useUpdateTreatmentRecordMutation,
} from '@/apis/services/medical';
import showSuccessMsg from '@/utils/showSuccessMsg';

export interface ProcedureRow {
  kind: ProcedureKind;
  name: string;
  cost: string;
  note: string;
}

export interface PrescriptionRow {
  drugName: string;
  dose: string;
  frequency: string;
  durationDays: string;
  instructions: string;
}

export interface TreatmentRecordFormValues {
  visitDate: string | null;
  followUpDate: string | null;
  chiefComplaint: string;
  diagnosis: string;
  clinicalNotes: string;
  procedures: ProcedureRow[];
  prescriptions: PrescriptionRow[];
}

export const EMPTY_PROCEDURE: ProcedureRow = { kind: 'EXAMINATION', name: '', cost: '', note: '' };
export const EMPTY_PRESCRIPTION: PrescriptionRow = {
  drugName: '',
  dose: '',
  frequency: '',
  durationDays: '',
  instructions: '',
};

interface UseTreatmentRecordFormParams {
  /** Edit mode when set. */
  record?: TreatmentRecord;
  patientId?: ID;
  appointmentId?: ID;
  /** Default visit day for a new record (the appointment's day). */
  defaultVisitDate?: string | null;
}

const orNull = (value: string) => value.trim() || null;
const numberOrNull = (value: string) => {
  const number = Number(value.trim());
  return value.trim() && !Number.isNaN(number) ? number : null;
};

const toFormValues = (record: TreatmentRecord): TreatmentRecordFormValues => ({
  visitDate: dayjs(record.visitDate).format('YYYY-MM-DD'),
  followUpDate: record.followUpDate ? dayjs(record.followUpDate).format('YYYY-MM-DD') : null,
  chiefComplaint: record.chiefComplaint ?? '',
  diagnosis: record.diagnosis ?? '',
  clinicalNotes: record.clinicalNotes ?? '',
  procedures: record.procedures.map((procedure) => ({
    kind: procedure.kind,
    name: procedure.name,
    cost: procedure.cost ?? '',
    note: procedure.note ?? '',
  })),
  prescriptions: record.prescriptions.map((prescription) => ({
    drugName: prescription.drugName,
    dose: prescription.dose ?? '',
    frequency: prescription.frequency ?? '',
    durationDays: prescription.durationDays ? String(prescription.durationDays) : '',
    instructions: prescription.instructions ?? '',
  })),
});

/** Create / edit a treatment record: fields, repeating procedure & prescription rows, submit. */
export default function useTreatmentRecordForm({
  record,
  patientId,
  appointmentId,
  defaultVisitDate,
}: UseTreatmentRecordFormParams) {
  const router = useRouter();
  const [createRecord, { isLoading: isCreating }] = useCreateTreatmentRecordMutation();
  const [updateRecord, { isLoading: isUpdating }] = useUpdateTreatmentRecordMutation();

  const form = useForm<TreatmentRecordFormValues>({
    defaultValues: {
      visitDate: dayjs().format('YYYY-MM-DD'),
      followUpDate: null,
      chiefComplaint: '',
      diagnosis: '',
      clinicalNotes: '',
      procedures: [],
      prescriptions: [],
    },
  });
  const procedures = useFieldArray({ control: form.control, name: 'procedures' });
  const prescriptions = useFieldArray({ control: form.control, name: 'prescriptions' });

  useEffect(() => {
    if (record) form.reset(toFormValues(record));
  }, [record, form]);

  useEffect(() => {
    if (!record && defaultVisitDate) {
      form.setValue('visitDate', dayjs(defaultVisitDate).format('YYYY-MM-DD'));
    }
  }, [record, defaultVisitDate, form]);

  const submit = form.handleSubmit(async (values) => {
    if (!values.visitDate) return;
    const body: TreatmentRecordBody = {
      visitDate: values.visitDate,
      followUpDate: values.followUpDate,
      chiefComplaint: orNull(values.chiefComplaint),
      diagnosis: orNull(values.diagnosis),
      clinicalNotes: orNull(values.clinicalNotes),
      procedures: values.procedures.map((procedure) => ({
        kind: procedure.kind,
        name: procedure.name.trim(),
        cost: numberOrNull(procedure.cost),
        note: orNull(procedure.note),
      })),
      prescriptions: values.prescriptions.map((prescription) => ({
        drugName: prescription.drugName.trim(),
        dose: orNull(prescription.dose),
        frequency: orNull(prescription.frequency),
        durationDays: numberOrNull(prescription.durationDays),
        instructions: orNull(prescription.instructions),
      })),
    };
    try {
      if (record) {
        await updateRecord({ id: record.id, body }).unwrap();
      } else if (patientId) {
        await createRecord({ ...body, patientId, appointmentId }).unwrap();
      } else {
        return;
      }
      showSuccessMsg({ msg: t('MED_RECORD_SAVED') });
      router.back();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  return {
    control: form.control,
    procedures,
    prescriptions,
    submit,
    isSubmitting: isCreating || isUpdating,
  };
}
