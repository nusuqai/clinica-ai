import { Fragment } from 'react';
import { ActivityIndicator, Linking, View } from 'react-native';
import { t } from 'i18next';
import { Attachment } from '@/apis/@types/common';
import {
  useDeleteAppointmentAttachmentMutation,
  useRenameAppointmentAttachmentMutation,
  useUploadAppointmentAttachmentMutation,
} from '@/apis/services/appointments';
import { EmptyState, Icon, IconButton, ListRow, Text } from '@/components/shared/ui';
import { SectionCard, showActions, showConfirm, showInput } from '@/components/shared/wrappers';
import { COLORS } from '@/constants/Colors';
import { formatDate, formatFileSize } from '@/utils/format';
import { theme } from '@/utils/getTheme';
import showSuccessMsg from '@/utils/showSuccessMsg';
import useAttachmentUpload from '../../hooks/useAttachmentUpload';
import { AttachmentsSectionProps } from './types';
import styles from './styles';

const KIND_ICONS = { image: 'image', pdf: 'fileText', document: 'file' } as const;

/** Visit files (lab results, scans, documents): upload, open, rename, delete. */
export default function AttachmentsSection({
  appointmentId,
  attachments,
}: AttachmentsSectionProps) {
  const [uploadAttachment] = useUploadAppointmentAttachmentMutation();
  const [renameAttachment] = useRenameAppointmentAttachmentMutation();
  const [deleteAttachment] = useDeleteAppointmentAttachmentMutation();
  const { pickAndUpload, isUploading } = useAttachmentUpload({
    upload: async (file) => {
      await uploadAttachment({ id: appointmentId, file }).unwrap();
      showSuccessMsg({ msg: t('APPT_ATTACHMENT_UPLOADED') });
    },
  });

  const open = (attachment: Attachment) => {
    Linking.openURL(attachment.url).catch(() => undefined);
  };

  const rename = async (attachment: Attachment) => {
    const fileName = await showInput({
      title: 'RENAME',
      label: 'APPT_ATTACHMENT_NAME',
      initialValue: attachment.fileName,
      isRequired: true,
    });
    if (!fileName?.trim() || fileName.trim() === attachment.fileName) return;
    try {
      await renameAttachment({
        id: appointmentId,
        attachmentId: attachment.id,
        body: { fileName: fileName.trim() },
      }).unwrap();
      showSuccessMsg({ msg: t('SAVED_SUCCESSFULLY') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const remove = async (attachment: Attachment) => {
    const { confirmed } = await showConfirm({
      title: 'APPT_ATTACHMENT_DELETE_TITLE',
      description: attachment.fileName,
      autoTranslate: false,
      confirmTitle: 'DELETE',
      isDestructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteAttachment({ id: appointmentId, attachmentId: attachment.id }).unwrap();
      showSuccessMsg({ msg: t('DELETED_SUCCESSFULLY') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const openMenu = async (attachment: Attachment) => {
    const key = await showActions({
      title: attachment.fileName,
      actions: [
        { key: 'OPEN', label: 'OPEN', icon: 'externalLink' },
        { key: 'RENAME', label: 'RENAME', icon: 'pencil' },
        { key: 'DELETE', label: 'DELETE', icon: 'trash2', isDestructive: true },
      ],
    });
    if (key === 'OPEN') open(attachment);
    if (key === 'RENAME') await rename(attachment);
    if (key === 'DELETE') await remove(attachment);
  };

  return (
    <SectionCard
      title="APPT_ATTACHMENTS_SECTION"
      action={isUploading ? undefined : { title: 'UPLOAD', icon: 'upload', onPress: pickAndUpload }}
    >
      {isUploading && (
        <View style={styles.uploading}>
          <ActivityIndicator size="small" color={COLORS[theme].icon.action} />
          <Text variant="sm" color="caption">
            APPT_UPLOADING
          </Text>
        </View>
      )}
      {attachments.length
        ? attachments.map((attachment, index) => (
            <Fragment key={attachment.id}>
              {index > 0 && <View style={styles.divider} />}
              <ListRow
                leading={
                  <View style={styles.fileIcon}>
                    <Icon name={KIND_ICONS[attachment.kind]} size={20} color="secondary" />
                  </View>
                }
                title={attachment.fileName}
                meta={`${formatFileSize(attachment.size)} · ${formatDate(attachment.createdAt)}`}
                showChevron={false}
                onPress={() => open(attachment)}
                onLongPress={() => openMenu(attachment)}
                trailing={
                  <IconButton
                    icon="ellipsisVertical"
                    accessibilityLabel="MORE_ACTIONS"
                    onPress={() => openMenu(attachment)}
                  />
                }
              />
            </Fragment>
          ))
        : !isUploading && <EmptyState isCompact icon="paperclip" title="APPT_NO_ATTACHMENTS" />}
    </SectionCard>
  );
}
