import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { Package } from '@/apis/services/catalog/types';
import { useDeletePackageMutation, useSetPackageActiveMutation } from '@/apis/services/catalog';
import { showActions, showConfirm } from '@/components/shared/wrappers';
import showSuccessMsg from '@/utils/showSuccessMsg';

/** The ⋮ menu of a package row: edit, enable/disable, delete (disable once it was sold). */
export default function usePackageActions() {
  const router = useRouter();
  const [setPackageActive] = useSetPackageActiveMutation();
  const [deletePackage] = useDeletePackageMutation();

  const edit = useCallback(
    (pkg: Package) =>
      router.push({ pathname: '/catalog/packages/[id]/edit', params: { id: pkg.id } }),
    [router]
  );

  const setActive = useCallback(
    async (pkg: Package, isActive: boolean) => {
      try {
        await setPackageActive({ id: pkg.id, isActive }).unwrap();
        showSuccessMsg({ msg: t(isActive ? 'PKG_ENABLED' : 'PKG_DISABLED_MSG') });
      } catch {
        // The error toast is shown by the API error middleware.
      }
    },
    [setPackageActive]
  );

  const remove = useCallback(
    async (pkg: Package) => {
      if (pkg.soldCount > 0) {
        const { confirmed } = await showConfirm({
          title: 'PKG_SOLD_TITLE',
          description: pkg.isActive ? 'PKG_SOLD_DESCRIPTION' : 'PKG_SOLD_DISABLED_DESCRIPTION',
          confirmTitle: pkg.isActive ? 'DISABLE' : 'CLOSE',
        });
        if (confirmed && pkg.isActive) await setActive(pkg, false);
        return;
      }
      const { confirmed } = await showConfirm({
        title: 'PKG_DELETE_TITLE',
        description: t('PKG_DELETE_DESCRIPTION', { name: pkg.name }),
        autoTranslate: false,
        confirmTitle: 'DELETE',
        isDestructive: true,
      });
      if (!confirmed) return;
      try {
        await deletePackage(pkg.id).unwrap();
        showSuccessMsg({ msg: t('DELETED_SUCCESSFULLY') });
      } catch {
        // The error toast is shown by the API error middleware.
      }
    },
    [deletePackage, setActive]
  );

  const openActions = useCallback(
    async (pkg: Package) => {
      const key = await showActions({
        title: pkg.name,
        actions: [
          { key: 'edit', label: 'EDIT', icon: 'pencil' },
          {
            key: 'toggle',
            label: pkg.isActive ? 'DISABLE' : 'ENABLE',
            icon: pkg.isActive ? 'ban' : 'power',
          },
          { key: 'delete', label: 'DELETE', icon: 'trash2', isDestructive: true },
        ],
      });
      if (key === 'edit') edit(pkg);
      if (key === 'toggle') await setActive(pkg, !pkg.isActive);
      if (key === 'delete') await remove(pkg);
    },
    [edit, remove, setActive]
  );

  return { edit, openActions };
}
