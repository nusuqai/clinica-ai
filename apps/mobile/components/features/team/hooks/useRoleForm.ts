import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { ClinicRole } from '@/apis/services/team/types';
import { PermissionKey } from '@/apis/services/auth/types';
import {
  useCreateClinicRoleMutation,
  useDeleteClinicRoleMutation,
  useUpdateClinicRoleMutation,
} from '@/apis/services/team';
import { showConfirm } from '@/components/shared/wrappers';
import showSuccessMsg from '@/utils/showSuccessMsg';

export interface RoleFormValues {
  name: string;
  description: string;
  permissions: PermissionKey[];
}

/** Create / edit / delete a custom role. Deleting is blocked while members hold the role. */
export default function useRoleForm(role: ClinicRole | undefined) {
  const router = useRouter();
  const [createRole, { isLoading: isCreating }] = useCreateClinicRoleMutation();
  const [updateRole, { isLoading: isUpdating }] = useUpdateClinicRoleMutation();
  const [deleteRole, { isLoading: isDeleting }] = useDeleteClinicRoleMutation();

  const form = useForm<RoleFormValues>({
    defaultValues: { name: '', description: '', permissions: [] },
  });

  useEffect(() => {
    if (role) {
      form.reset({
        name: role.name,
        description: role.description ?? '',
        permissions: role.permissions,
      });
    }
  }, [role, form]);

  const submit = form.handleSubmit(async (values) => {
    const body = {
      name: values.name.trim(),
      description: values.description.trim() || null,
      permissions: values.permissions,
    };
    try {
      if (role) {
        await updateRole({ id: role.id, body }).unwrap();
      } else {
        await createRole(body).unwrap();
      }
      showSuccessMsg({ msg: t('SAVED_SUCCESSFULLY') });
      router.back();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  const remove = async () => {
    if (!role || role.membersCount > 0) return;
    const { confirmed } = await showConfirm({
      title: 'TEAM_DELETE_ROLE_TITLE',
      description: t('TEAM_DELETE_ROLE_DESCRIPTION', { name: role.name }),
      autoTranslate: false,
      confirmTitle: 'DELETE',
      isDestructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteRole(role.id).unwrap();
      showSuccessMsg({ msg: t('DELETED_SUCCESSFULLY') });
      router.back();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  return {
    control: form.control,
    submit,
    remove,
    isSubmitting: isCreating || isUpdating,
    isDeleting,
  };
}
