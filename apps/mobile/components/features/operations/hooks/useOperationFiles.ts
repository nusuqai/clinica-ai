import { Linking } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { t } from 'i18next';
import { Attachment, ID, UploadFile } from '@/apis/@types/common';
import {
  useDeleteOperationAttachmentMutation,
  useUploadOperationAttachmentMutation,
} from '@/apis/services/operations';
import { showActions, showConfirm } from '@/components/shared/wrappers';
import showSuccessMsg from '@/utils/showSuccessMsg';

const pickImage = async (): Promise<UploadFile | null> => {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.8,
  });
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) return null;
  return {
    uri: asset.uri,
    name: asset.fileName ?? `image-${Date.now()}.jpg`,
    type: asset.mimeType ?? 'image/jpeg',
  };
};

const pickDocument = async (): Promise<UploadFile | null> => {
  const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) return null;
  return {
    uri: asset.uri,
    name: asset.name,
    type: asset.mimeType ?? 'application/octet-stream',
  };
};

/** Upload (gallery image or document), open and delete the files of a case. */
export default function useOperationFiles(operationId: ID) {
  const [upload, { isLoading: isUploading }] = useUploadOperationAttachmentMutation();
  const [remove] = useDeleteOperationAttachmentMutation();

  const pickAndUpload = async () => {
    const source = await showActions({
      title: 'OPS_FILES_UPLOAD',
      autoTranslateTitle: true,
      actions: [
        { key: 'image', label: 'OPS_FILES_FROM_GALLERY', icon: 'image' },
        { key: 'document', label: 'OPS_FILES_FROM_DOCUMENTS', icon: 'fileText' },
      ],
    });
    if (!source) return;
    const file = source === 'image' ? await pickImage() : await pickDocument();
    if (!file) return;
    try {
      await upload({ id: operationId, file }).unwrap();
      showSuccessMsg({ msg: t('OPS_FILES_UPLOADED') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const open = (attachment: Attachment) => {
    void Linking.openURL(attachment.url);
  };

  const confirmDelete = async (attachment: Attachment) => {
    const { confirmed } = await showConfirm({
      title: 'OPS_FILES_DELETE_TITLE',
      description: attachment.fileName,
      autoTranslate: false,
      confirmTitle: 'DELETE',
      isDestructive: true,
    });
    if (!confirmed) return;
    try {
      await remove({ id: operationId, attachmentId: attachment.id }).unwrap();
      showSuccessMsg({ msg: t('DELETED_SUCCESSFULLY') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  return { pickAndUpload, open, confirmDelete, isUploading };
}
