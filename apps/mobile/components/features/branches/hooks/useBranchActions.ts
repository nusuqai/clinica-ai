import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { Branch } from '@/apis/services/branches/types';
import {
  useDeleteBranchMutation,
  useSetBranchActiveMutation,
  useSetMainBranchMutation,
} from '@/apis/services/branches';
import { SheetAction, showActions, showConfirm } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import showSuccessMsg from '@/utils/showSuccessMsg';

/** The ⋮ menu of a branch card: edit, set as main, enable/disable, delete. */
export default function useBranchActions() {
  const router = useRouter();
  const { can } = useSession();
  const canManageClinic = can('clinic');
  const [setMain] = useSetMainBranchMutation();
  const [setActive] = useSetBranchActiveMutation();
  const [deleteBranch] = useDeleteBranchMutation();

  const openActions = async (branch: Branch) => {
    const actions: SheetAction[] = [{ key: 'edit', label: 'EDIT', icon: 'pencil' }];
    if (canManageClinic && !branch.isMain) {
      actions.push({ key: 'main', label: 'BRANCH_SET_MAIN', icon: 'star' });
    }
    actions.push(
      branch.isActive
        ? { key: 'toggle', label: 'BRANCH_DISABLE', icon: 'power' }
        : { key: 'toggle', label: 'BRANCH_ENABLE', icon: 'power' }
    );
    if (canManageClinic) {
      actions.push({ key: 'delete', label: 'DELETE', icon: 'trash2', isDestructive: true });
    }

    const key = await showActions({ title: branch.name, actions });
    try {
      if (key === 'edit') {
        router.push({ pathname: '/branches/[id]', params: { id: branch.id } });
      } else if (key === 'main') {
        await setMain(branch.id).unwrap();
        showSuccessMsg({ msg: t('BRANCH_MAIN_UPDATED') });
      } else if (key === 'toggle') {
        if (branch.isActive) {
          const { confirmed } = await showConfirm({
            title: 'BRANCH_DISABLE_CONFIRM_TITLE',
            description: 'BRANCH_DISABLE_CONFIRM_DESCRIPTION',
            confirmTitle: 'BRANCH_DISABLE',
            isDestructive: true,
          });
          if (!confirmed) return;
        }
        await setActive({ id: branch.id, isActive: !branch.isActive }).unwrap();
        showSuccessMsg({ msg: t('SAVED_SUCCESSFULLY') });
      } else if (key === 'delete') {
        const { confirmed } = await showConfirm({
          title: 'BRANCH_DELETE_CONFIRM_TITLE',
          description: 'BRANCH_DELETE_CONFIRM_DESCRIPTION',
          confirmTitle: 'DELETE',
          isDestructive: true,
        });
        if (!confirmed) return;
        await deleteBranch(branch.id).unwrap();
        showSuccessMsg({ msg: t('DELETED_SUCCESSFULLY') });
      }
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  return { openActions };
}
