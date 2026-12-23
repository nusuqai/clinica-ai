import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { AppointmentStatus, ID } from '@/apis/@types/common';
import {
  useUpdateAppointmentStatusMutation,
  useUpdateDoctorNotesMutation,
} from '@/apis/services/appointments';
import { SheetAction, showActions, showConfirm, showInput } from '@/components/shared/wrappers';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { STATUS_ACTIONS, STATUS_TRANSITIONS } from '../constants';

/** What the actions sheet needs to know about an appointment. */
interface ActionTarget {
  id: ID;
  status: AppointmentStatus;
  patientName: string;
  doctorNotes: string | null;
}

interface OpenActionsOptions {
  /** Adds "doctor notes" (doctor tab, detail screen). */
  hasNotes?: boolean;
  /** Adds "details" (lists). */
  hasDetails?: boolean;
}

interface UseAppointmentActionsReturn {
  /** Moves to a status; COMPLETED opens the complete-visit screen, CANCELLED asks for a reason. */
  changeStatus: (id: ID, status: AppointmentStatus) => Promise<void>;
  editDoctorNotes: (id: ID, current: string | null) => Promise<void>;
  /** Shows the allowed actions for the appointment and runs the chosen one. */
  openActions: (target: ActionTarget, options?: OpenActionsOptions) => Promise<void>;
  isUpdating: boolean;
}

const NOTES_KEY = 'NOTES';
const DETAILS_KEY = 'DETAILS';

/** Status changes and doctor notes, shared by the lists and the detail screen. */
export default function useAppointmentActions(): UseAppointmentActionsReturn {
  const router = useRouter();
  const [updateStatus, { isLoading: isUpdatingStatus }] = useUpdateAppointmentStatusMutation();
  const [updateNotes, { isLoading: isUpdatingNotes }] = useUpdateDoctorNotesMutation();

  const changeStatus = useCallback(
    async (id: ID, status: AppointmentStatus) => {
      if (status === 'COMPLETED') {
        router.push({ pathname: '/appointments/[id]/complete', params: { id } });
        return;
      }
      let cancellationReason: string | undefined;
      if (status === 'CANCELLED') {
        const { confirmed, reason } = await showConfirm({
          title: 'APPT_CANCEL_TITLE',
          description: 'APPT_CANCEL_DESCRIPTION',
          confirmTitle: 'APPT_CANCEL_CONFIRM',
          isDestructive: true,
          reason: { label: 'APPT_CANCEL_REASON', placeholder: 'APPT_CANCEL_REASON_PLACEHOLDER' },
        });
        if (!confirmed) return;
        cancellationReason = reason?.trim() || undefined;
      }
      try {
        await updateStatus({ id, body: { status, cancellationReason } }).unwrap();
        showSuccessMsg({ msg: t('APPT_STATUS_UPDATED') });
      } catch {
        // The error toast is shown by the API error middleware.
      }
    },
    [router, updateStatus]
  );

  const editDoctorNotes = useCallback(
    async (id: ID, current: string | null) => {
      const value = await showInput({
        title: 'APPT_DOCTOR_NOTES',
        label: 'APPT_DOCTOR_NOTES',
        placeholder: 'APPT_DOCTOR_NOTES_PLACEHOLDER',
        initialValue: current ?? '',
        isMultiline: true,
      });
      if (value === undefined) return;
      try {
        await updateNotes({ id, doctorNotes: value.trim() || null }).unwrap();
        showSuccessMsg({ msg: t('APPT_NOTES_SAVED') });
      } catch {
        // The error toast is shown by the API error middleware.
      }
    },
    [updateNotes]
  );

  const openActions = useCallback(
    async (
      target: ActionTarget,
      { hasNotes = false, hasDetails = false }: OpenActionsOptions = {}
    ) => {
      const actions: SheetAction[] = STATUS_TRANSITIONS[target.status].map((status) => ({
        key: status,
        ...STATUS_ACTIONS[status],
      }));
      if (hasNotes)
        actions.push({ key: NOTES_KEY, label: 'APPT_DOCTOR_NOTES', icon: 'stickyNote' });
      if (hasDetails) actions.push({ key: DETAILS_KEY, label: 'VIEW_DETAILS', icon: 'fileText' });
      if (!actions.length) return;

      const key = await showActions({ title: target.patientName, actions });
      if (!key) return;
      if (key === NOTES_KEY) {
        await editDoctorNotes(target.id, target.doctorNotes);
        return;
      }
      if (key === DETAILS_KEY) {
        router.push({ pathname: '/appointments/[id]', params: { id: target.id } });
        return;
      }
      await changeStatus(target.id, key as AppointmentStatus);
    },
    [changeStatus, editDoctorNotes, router]
  );

  return {
    changeStatus,
    editDoctorNotes,
    openActions,
    isUpdating: isUpdatingStatus || isUpdatingNotes,
  };
}
