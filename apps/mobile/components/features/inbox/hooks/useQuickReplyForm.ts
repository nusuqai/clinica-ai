import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { UploadFile } from '@/apis/@types/common';
import { QuickReply } from '@/apis/services/inbox/types';
import { useCreateQuickReplyMutation, useUpdateQuickReplyMutation } from '@/apis/services/inbox';
import showSuccessMsg from '@/utils/showSuccessMsg';

export interface QuickReplyFormValues {
  title: string;
  content: string;
  category: string;
}

interface UseQuickReplyFormParams {
  /** Edit mode when set. */
  quickReply?: QuickReply;
}

/** Create / edit a quick reply: fields, optional image and submit. */
export default function useQuickReplyForm({ quickReply }: UseQuickReplyFormParams) {
  const router = useRouter();
  const [image, setImage] = useState<UploadFile | null>(null);
  const [isImageRemoved, setIsImageRemoved] = useState(false);
  const [createQuickReply, { isLoading: isCreating }] = useCreateQuickReplyMutation();
  const [updateQuickReply, { isLoading: isUpdating }] = useUpdateQuickReplyMutation();

  const form = useForm<QuickReplyFormValues>({
    defaultValues: { title: '', content: '', category: '' },
  });

  useEffect(() => {
    if (quickReply) {
      form.reset({
        title: quickReply.title,
        content: quickReply.content,
        category: quickReply.category ?? '',
      });
    }
  }, [quickReply, form]);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setImage({
      uri: asset.uri,
      name: asset.fileName ?? `quick-reply-${Date.now()}.jpg`,
      type: asset.mimeType ?? 'image/jpeg',
    });
    setIsImageRemoved(false);
  };

  const removeImage = () => {
    setImage(null);
    setIsImageRemoved(true);
  };

  const submit = form.handleSubmit(async (values) => {
    const body = {
      title: values.title.trim(),
      content: values.content.trim(),
      category: values.category.trim() || null,
      image: image ?? undefined,
      removeImage: !image && isImageRemoved && !!quickReply?.mediaUrl,
    };
    try {
      if (quickReply) {
        await updateQuickReply({ id: quickReply.id, body }).unwrap();
      } else {
        await createQuickReply(body).unwrap();
      }
      showSuccessMsg({ msg: t('SAVED_SUCCESSFULLY') });
      router.back();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  });

  /** What to preview: the new pick, else the saved image unless removed. */
  const previewUri = image?.uri ?? (isImageRemoved ? null : (quickReply?.mediaUrl ?? null));

  return {
    control: form.control,
    submit,
    isSubmitting: isCreating || isUpdating,
    previewUri,
    pickImage,
    removeImage,
  };
}
