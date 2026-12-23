import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { ID } from '@/apis/@types/common';
import { WhatsappNumber } from '@/apis/services/whatsapp/types';
import { useGetBranchOptionsQuery } from '@/apis/services/lookups';
import {
  useCreateWhatsappNumberMutation,
  useDeleteWhatsappNumberMutation,
  useRelinkWhatsappNumberMutation,
  useSetPrimaryWhatsappNumberMutation,
  useUnlinkWhatsappNumberMutation,
} from '@/apis/services/whatsapp';
import { SheetAction, showActions, showConfirm, showInput } from '@/components/shared/wrappers';
import HandleErrors from '@/utils/handleErrors';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { digitsOnly } from '../meta';

const CLINIC_OWNER_KEY = '__clinic__';

/** Link / re-link / primary / unlink / delete flows for the clinic's WhatsApp Web numbers. */
export default function useWhatsappNumberActions() {
  const router = useRouter();
  const branches = useGetBranchOptionsQuery();
  const [create, { isLoading: isCreating }] = useCreateWhatsappNumberMutation();
  const [relink] = useRelinkWhatsappNumberMutation();
  const [setPrimary] = useSetPrimaryWhatsappNumberMutation();
  const [unlink] = useUnlinkWhatsappNumberMutation();
  const [remove] = useDeleteWhatsappNumberMutation();

  const openLink = useCallback(
    (id: ID) => router.push({ pathname: '/whatsapp/link', params: { id } }),
    [router]
  );

  /** Asks who owns the number (clinic or a branch), creates it, opens the link screen. */
  const addNumber = useCallback(async () => {
    let branchId: ID | undefined;
    const branchList = branches.data ?? [];
    if (branchList.length > 1) {
      const key = await showActions({
        title: 'WA_CHOOSE_OWNER',
        autoTranslateTitle: true,
        actions: [
          { key: CLINIC_OWNER_KEY, label: 'WA_OWNER_CLINIC', icon: 'building2' },
          ...branchList.map<SheetAction>((branch) => ({
            key: branch.id,
            label: branch.name,
            icon: 'mapPin',
          })),
        ],
      });
      if (!key) return;
      branchId = key === CLINIC_OWNER_KEY ? undefined : key;
    }
    try {
      const created = await create(branchId ? { branchId } : {}).unwrap();
      openLink(created.id);
    } catch {
      // The error toast is shown by the API error middleware.
    }
  }, [branches.data, create, openLink]);

  const relinkNumber = useCallback(
    async (number: WhatsappNumber) => {
      try {
        await relink(number.id).unwrap();
        openLink(number.id);
      } catch {
        // The error toast is shown by the API error middleware.
      }
    },
    [openLink, relink]
  );

  const unlinkNumber = useCallback(
    async (number: WhatsappNumber) => {
      const { confirmed } = await showConfirm({
        title: 'WA_UNLINK_NUMBER_TITLE',
        description: 'WA_UNLINK_NUMBER_DESCRIPTION',
        confirmTitle: 'WA_UNLINK_NUMBER',
        isDestructive: true,
      });
      if (!confirmed) return;
      try {
        await unlink(number.id).unwrap();
        showSuccessMsg({ msg: t('WA_NUMBER_UNLINKED') });
      } catch {
        // The error toast is shown by the API error middleware.
      }
    },
    [unlink]
  );

  /** Permanent delete: the member must type the phone number to confirm. */
  const deleteNumber = useCallback(
    async (number: WhatsappNumber) => {
      if (number.phone) {
        const typed = await showInput({
          title: 'WA_DELETE_NUMBER_TITLE',
          label: 'WA_DELETE_NUMBER_TYPE_PHONE',
          placeholder: number.phone,
          keyboardType: 'phone-pad',
          isRequired: true,
          confirmTitle: 'WA_DELETE_NUMBER',
        });
        if (typed === undefined) return;
        if (digitsOnly(typed) !== digitsOnly(number.phone)) {
          HandleErrors(t('WA_DELETE_PHONE_MISMATCH'));
          return;
        }
      } else {
        const { confirmed } = await showConfirm({
          title: 'WA_DELETE_NUMBER_TITLE',
          description: 'WA_DELETE_NUMBER_DESCRIPTION',
          confirmTitle: 'WA_DELETE_NUMBER',
          isDestructive: true,
        });
        if (!confirmed) return;
      }
      try {
        await remove(number.id).unwrap();
        showSuccessMsg({ msg: t('DELETED_SUCCESSFULLY') });
      } catch {
        // The error toast is shown by the API error middleware.
      }
    },
    [remove]
  );

  const openActions = useCallback(
    async (number: WhatsappNumber) => {
      const actions: SheetAction[] = [];
      if (!number.isPrimary && number.status === 'CONNECTED') {
        actions.push({ key: 'primary', label: 'WA_SET_PRIMARY', icon: 'star' });
      }
      if (number.status !== 'CONNECTED') {
        actions.push({ key: 'relink', label: 'WA_RELINK', icon: 'qrCode' });
      }
      if (number.status !== 'UNLINKED') {
        actions.push({ key: 'unlink', label: 'WA_UNLINK_NUMBER', icon: 'unlink' });
      }
      actions.push({
        key: 'delete',
        label: 'WA_DELETE_NUMBER',
        icon: 'trash2',
        isDestructive: true,
      });

      const key = await showActions({ title: number.phone ?? t('WA_NO_PHONE_YET'), actions });
      if (key === 'primary') {
        try {
          await setPrimary(number.id).unwrap();
          showSuccessMsg({ msg: t('WA_PRIMARY_SET') });
        } catch {
          // The error toast is shown by the API error middleware.
        }
      } else if (key === 'relink') {
        await relinkNumber(number);
      } else if (key === 'unlink') {
        await unlinkNumber(number);
      } else if (key === 'delete') {
        await deleteNumber(number);
      }
    },
    [deleteNumber, relinkNumber, setPrimary, unlinkNumber]
  );

  return { addNumber, isCreating, relinkNumber, openActions };
}
