import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { OperationDetail } from '@/apis/services/operations/types';
import { useChangeOperationStatusMutation } from '@/apis/services/operations';
import { showConfirm } from '@/components/shared/wrappers';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { STATUS_ACTIONS, StatusAction } from '../constants';

/** Status moves for a case (with an optional reason) and the "تحديد الموعد" shortcut. */
export default function useOperationStatusActions(operation?: OperationDetail) {
  const router = useRouter();
  const [changeStatus, { isLoading }] = useChangeOperationStatusMutation();
  const actions = operation ? STATUS_ACTIONS[operation.status] : [];

  const run = async (action: StatusAction) => {
    if (!operation) return;
    if (action.target === 'SCHEDULE') {
      router.push({ pathname: '/operations/[id]/schedule', params: { id: operation.id } });
      return;
    }
    const isCancel = action.target === 'CANCELLED';
    const { confirmed, reason } = await showConfirm({
      title: action.label,
      description: isCancel ? 'OPS_CANCEL_CONFIRM_DESCRIPTION' : 'OPS_STATUS_CONFIRM_DESCRIPTION',
      confirmTitle: action.label,
      isDestructive: isCancel,
      reason: { label: isCancel ? 'OPS_CANCEL_REASON' : 'OPS_STATUS_REASON', isRequired: false },
    });
    if (!confirmed) return;
    try {
      await changeStatus({
        id: operation.id,
        body: { status: action.target, reason: reason?.trim() || undefined },
      }).unwrap();
      showSuccessMsg({ msg: t('OPS_STATUS_UPDATED') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  return { actions, run, isChanging: isLoading };
}
