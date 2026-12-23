import { Fragment } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { iconsListType } from '@/@types/mainTypes';
import { AttachmentKind } from '@/apis/@types/common';
import { EmptyState, IconButton, Icon, ListRow } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import { formatDate, formatFileSize } from '@/utils/format';
import useOperationFiles from '../../hooks/useOperationFiles';
import { SPINNER_COLOR } from '../PatientPicker/styles';
import { OperationFilesProps } from './types';
import styles from './styles';

const KIND_ICONS: Record<AttachmentKind, iconsListType> = {
  image: 'image',
  pdf: 'fileText',
  document: 'file',
};

/** Case files (reports, scans, consent forms): upload, open, delete. */
export default function OperationFiles({ operation, canEdit }: OperationFilesProps) {
  const { pickAndUpload, open, confirmDelete, isUploading } = useOperationFiles(operation.id);

  return (
    <SectionCard
      title="OPS_FILES_TITLE"
      action={
        canEdit && !isUploading
          ? { title: 'UPLOAD', icon: 'upload', onPress: () => void pickAndUpload() }
          : undefined
      }
    >
      {isUploading && <ActivityIndicator size="small" color={SPINNER_COLOR} />}
      {operation.attachments.length ? (
        operation.attachments.map((attachment, index) => (
          <Fragment key={attachment.id}>
            {index > 0 && <View style={styles.divider} />}
            <ListRow
              leading={
                <View style={styles.fileIcon}>
                  <Icon name={KIND_ICONS[attachment.kind]} size={18} color="action" />
                </View>
              }
              title={attachment.fileName}
              meta={`${formatFileSize(attachment.size)} · ${formatDate(attachment.createdAt)}`}
              showChevron={false}
              onPress={() => open(attachment)}
              trailing={
                canEdit ? (
                  <IconButton
                    icon="trash2"
                    tone="danger"
                    accessibilityLabel="DELETE"
                    onPress={() => void confirmDelete(attachment)}
                  />
                ) : (
                  <Icon name="externalLink" size={16} color="caption" />
                )
              }
            />
          </Fragment>
        ))
      ) : (
        <EmptyState isCompact icon="paperclip" title="OPS_FILES_EMPTY" />
      )}
    </SectionCard>
  );
}
