import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { Service } from '@/apis/services/catalog/types';
import { useDeleteServiceMutation, useSetServiceActiveMutation } from '@/apis/services/catalog';
import { showActions, showConfirm } from '@/components/shared/wrappers';
import showSuccessMsg from '@/utils/showSuccessMsg';

/** The ⋮ menu of a service row: edit, enable/disable, delete (disable when it has bookings). */
export default function useServiceActions() {
  const router = useRouter();
  const [setServiceActive] = useSetServiceActiveMutation();
  const [deleteService] = useDeleteServiceMutation();

  const edit = useCallback(
    (service: Service) =>
      router.push({ pathname: '/catalog/services/[id]/edit', params: { id: service.id } }),
    [router]
  );

  const setActive = useCallback(
    async (service: Service, isActive: boolean) => {
      try {
        await setServiceActive({ id: service.id, isActive }).unwrap();
        showSuccessMsg({
          msg: t(isActive ? 'CATALOG_SERVICE_ENABLED' : 'CATALOG_SERVICE_DISABLED_MSG'),
        });
      } catch {
        // The error toast is shown by the API error middleware.
      }
    },
    [setServiceActive]
  );

  const remove = useCallback(
    async (service: Service) => {
      if (service.hasBookings) {
        const { confirmed } = await showConfirm({
          title: 'CATALOG_SERVICE_IN_USE_TITLE',
          description: service.isActive
            ? 'CATALOG_SERVICE_IN_USE_DESCRIPTION'
            : 'CATALOG_SERVICE_IN_USE_DISABLED_DESCRIPTION',
          confirmTitle: service.isActive ? 'DISABLE' : 'CLOSE',
        });
        if (confirmed && service.isActive) await setActive(service, false);
        return;
      }
      const { confirmed } = await showConfirm({
        title: 'CATALOG_DELETE_SERVICE_TITLE',
        description: t('CATALOG_DELETE_SERVICE_DESCRIPTION', { name: service.name }),
        autoTranslate: false,
        confirmTitle: 'DELETE',
        isDestructive: true,
      });
      if (!confirmed) return;
      try {
        await deleteService(service.id).unwrap();
        showSuccessMsg({ msg: t('DELETED_SUCCESSFULLY') });
      } catch {
        // The error toast is shown by the API error middleware.
      }
    },
    [deleteService, setActive]
  );

  const openActions = useCallback(
    async (service: Service) => {
      const key = await showActions({
        title: service.name,
        actions: [
          { key: 'edit', label: 'EDIT', icon: 'pencil' },
          {
            key: 'toggle',
            label: service.isActive ? 'DISABLE' : 'ENABLE',
            icon: service.isActive ? 'ban' : 'power',
          },
          { key: 'delete', label: 'DELETE', icon: 'trash2', isDestructive: true },
        ],
      });
      if (key === 'edit') edit(service);
      if (key === 'toggle') await setActive(service, !service.isActive);
      if (key === 'delete') await remove(service);
    },
    [edit, remove, setActive]
  );

  return { edit, openActions };
}
