import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { Offer } from '@/apis/services/catalog/types';
import {
  useDeleteOfferMutation,
  useDuplicateOfferMutation,
  useSetOfferActiveMutation,
} from '@/apis/services/catalog';
import { showActions, showConfirm } from '@/components/shared/wrappers';
import showSuccessMsg from '@/utils/showSuccessMsg';

/** The ⋮ menu of an offer row: pause/resume, edit, duplicate (paused copy), delete (unused only). */
export default function useOfferActions() {
  const router = useRouter();
  const [setOfferActive] = useSetOfferActiveMutation();
  const [duplicateOffer] = useDuplicateOfferMutation();
  const [deleteOffer] = useDeleteOfferMutation();

  const edit = useCallback(
    (offer: Offer) =>
      router.push({ pathname: '/catalog/offers/[id]/edit', params: { id: offer.id } }),
    [router]
  );

  const setActive = useCallback(
    async (offer: Offer, isActive: boolean) => {
      try {
        await setOfferActive({ id: offer.id, isActive }).unwrap();
        showSuccessMsg({ msg: t(isActive ? 'OFFER_RESUMED' : 'OFFER_PAUSED') });
      } catch {
        // The error toast is shown by the API error middleware.
      }
    },
    [setOfferActive]
  );

  const duplicate = useCallback(
    async (offer: Offer) => {
      try {
        await duplicateOffer(offer.id).unwrap();
        showSuccessMsg({ msg: t('OFFER_DUPLICATED') });
      } catch {
        // The error toast is shown by the API error middleware.
      }
    },
    [duplicateOffer]
  );

  const remove = useCallback(
    async (offer: Offer) => {
      if (offer.usedCount > 0) {
        const { confirmed } = await showConfirm({
          title: 'OFFER_IN_USE_TITLE',
          description: offer.isActive
            ? 'OFFER_IN_USE_DESCRIPTION'
            : 'OFFER_IN_USE_PAUSED_DESCRIPTION',
          confirmTitle: offer.isActive ? 'OFFER_PAUSE' : 'CLOSE',
        });
        if (confirmed && offer.isActive) await setActive(offer, false);
        return;
      }
      const { confirmed } = await showConfirm({
        title: 'OFFER_DELETE_TITLE',
        description: t('OFFER_DELETE_DESCRIPTION', { name: offer.name }),
        autoTranslate: false,
        confirmTitle: 'DELETE',
        isDestructive: true,
      });
      if (!confirmed) return;
      try {
        await deleteOffer(offer.id).unwrap();
        showSuccessMsg({ msg: t('DELETED_SUCCESSFULLY') });
      } catch {
        // The error toast is shown by the API error middleware.
      }
    },
    [deleteOffer, setActive]
  );

  const openActions = useCallback(
    async (offer: Offer) => {
      const key = await showActions({
        title: offer.name,
        actions: [
          {
            key: 'toggle',
            label: offer.isActive ? 'OFFER_PAUSE' : 'OFFER_RESUME',
            icon: offer.isActive ? 'pause' : 'play',
          },
          { key: 'edit', label: 'EDIT', icon: 'pencil' },
          { key: 'duplicate', label: 'OFFER_DUPLICATE', icon: 'copy' },
          { key: 'delete', label: 'DELETE', icon: 'trash2', isDestructive: true },
        ],
      });
      if (key === 'toggle') await setActive(offer, !offer.isActive);
      if (key === 'edit') edit(offer);
      if (key === 'duplicate') await duplicate(offer);
      if (key === 'delete') await remove(offer);
    },
    [duplicate, edit, remove, setActive]
  );

  return { edit, openActions };
}
