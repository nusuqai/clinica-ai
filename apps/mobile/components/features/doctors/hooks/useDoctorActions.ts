import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { ID } from '@/apis/@types/common';
import { useDeleteDoctorMutation, useSetDoctorActiveMutation } from '@/apis/services/doctors';
import { showActions, showConfirm } from '@/components/shared/wrappers';
import showSuccessMsg from '@/utils/showSuccessMsg';

interface DoctorActionTarget {
  id: ID;
  fullName: string;
  isActive: boolean;
}

interface UseDoctorActionsParams {
  /** Called after a successful delete (e.g. leave the detail screen). */
  onDeleted?: () => void;
  /** Hide "View" when already on the doctor's screen. */
  canView?: boolean;
}

/** The ⋮ menu of a doctor: view, edit, activate / deactivate, delete. */
export default function useDoctorActions({
  onDeleted,
  canView = true,
}: UseDoctorActionsParams = {}) {
  const router = useRouter();
  const [setActive] = useSetDoctorActiveMutation();
  const [deleteDoctor] = useDeleteDoctorMutation();

  const toggleActive = async (doctor: DoctorActionTarget) => {
    try {
      await setActive({ id: doctor.id, isActive: !doctor.isActive }).unwrap();
      showSuccessMsg({
        msg: t(doctor.isActive ? 'DOCTORS_DEACTIVATED' : 'DOCTORS_ACTIVATED'),
      });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const remove = async (doctor: DoctorActionTarget) => {
    const { confirmed } = await showConfirm({
      title: 'DOCTORS_DELETE_TITLE',
      description: 'DOCTORS_DELETE_DESCRIPTION',
      confirmTitle: 'DELETE',
      isDestructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteDoctor(doctor.id).unwrap();
      showSuccessMsg({ msg: t('DELETED_SUCCESSFULLY') });
      onDeleted?.();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const open = async (doctor: DoctorActionTarget) => {
    const key = await showActions({
      title: doctor.fullName,
      actions: [
        ...(canView ? [{ key: 'view', label: 'VIEW_DETAILS', icon: 'user' as const }] : []),
        { key: 'edit', label: 'EDIT', icon: 'pencil' },
        doctor.isActive
          ? { key: 'toggle', label: 'DOCTORS_DEACTIVATE', icon: 'power' }
          : { key: 'toggle', label: 'DOCTORS_ACTIVATE', icon: 'circleCheck' },
        { key: 'delete', label: 'DELETE', icon: 'trash2', isDestructive: true },
      ],
    });

    if (key === 'view') router.push({ pathname: '/doctors/[id]', params: { id: doctor.id } });
    if (key === 'edit') router.push({ pathname: '/doctors/[id]/edit', params: { id: doctor.id } });
    if (key === 'toggle') await toggleActive(doctor);
    if (key === 'delete') await remove(doctor);
  };

  return { open };
}
