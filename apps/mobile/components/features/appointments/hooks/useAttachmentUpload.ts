import { useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import Toast from 'react-native-toast-message';
import { t } from 'i18next';
import { UploadFile } from '@/apis/@types/common';
import { showActions, showInput } from '@/components/shared/wrappers';
import { MAX_ATTACHMENT_BYTES } from '../constants';

interface PickedFile extends UploadFile {
  size: number | undefined;
}

interface UseAttachmentUploadParams {
  /** Uploads the picked (and named) file. Should throw on failure. */
  upload: (file: UploadFile) => Promise<unknown>;
}

interface UseAttachmentUploadReturn {
  /** Asks for the source (camera / gallery / files), the file name, then uploads. */
  pickAndUpload: () => Promise<void>;
  isUploading: boolean;
}

const extensionOf = (name: string) => {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot) : '';
};

const baseNameOf = (name: string) => {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(0, dot) : name;
};

async function pickFromCamera(): Promise<PickedFile | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) return null;
  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  return {
    uri: asset.uri,
    name: asset.fileName ?? `photo-${Date.now()}.jpg`,
    type: asset.mimeType ?? 'image/jpeg',
    size: asset.fileSize,
  };
}

async function pickFromGallery(): Promise<PickedFile | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.8,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  return {
    uri: asset.uri,
    name: asset.fileName ?? `image-${Date.now()}.jpg`,
    type: asset.mimeType ?? 'image/jpeg',
    size: asset.fileSize,
  };
}

async function pickDocument(): Promise<PickedFile | null> {
  const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  return {
    uri: asset.uri,
    name: asset.name,
    type: asset.mimeType ?? 'application/octet-stream',
    size: asset.size,
  };
}

const PICKERS: Record<string, () => Promise<PickedFile | null>> = {
  CAMERA: pickFromCamera,
  GALLERY: pickFromGallery,
  FILES: pickDocument,
};

/** Pick a file (max 25 MB), let the user rename it, then upload it. */
export default function useAttachmentUpload({
  upload,
}: UseAttachmentUploadParams): UseAttachmentUploadReturn {
  const [isUploading, setIsUploading] = useState(false);

  const pickAndUpload = async () => {
    const source = await showActions({
      title: 'APPT_ATTACHMENT_SOURCE',
      autoTranslateTitle: true,
      actions: [
        { key: 'CAMERA', label: 'APPT_SOURCE_CAMERA', icon: 'image' },
        { key: 'GALLERY', label: 'APPT_SOURCE_GALLERY', icon: 'image' },
        { key: 'FILES', label: 'APPT_SOURCE_FILES', icon: 'fileText' },
      ],
    });
    const picker = source ? PICKERS[source] : undefined;
    if (!picker) return;

    const file = await picker();
    if (!file) return;
    if (file.size && file.size > MAX_ATTACHMENT_BYTES) {
      Toast.show({ type: 'error', text1: t('ERROR'), text2: t('APPT_ATTACHMENT_TOO_LARGE') });
      return;
    }

    const name = await showInput({
      title: 'APPT_ATTACHMENT_NAME_TITLE',
      label: 'APPT_ATTACHMENT_NAME',
      initialValue: baseNameOf(file.name),
      isRequired: true,
      confirmTitle: 'UPLOAD',
    });
    if (name === undefined) return;
    const fileName = `${name.trim() || baseNameOf(file.name)}${extensionOf(file.name)}`;

    setIsUploading(true);
    try {
      await upload({ uri: file.uri, name: fileName, type: file.type });
    } catch {
      // The error toast is shown by the API error middleware.
    } finally {
      setIsUploading(false);
    }
  };

  return { pickAndUpload, isUploading };
}
