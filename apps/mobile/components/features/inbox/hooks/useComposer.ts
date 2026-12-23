import { useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { t } from 'i18next';
import { ID, UploadFile } from '@/apis/@types/common';
import { ConversationDetail, QuickReply, ThreadMessage } from '@/apis/services/inbox/types';
import { useAddInternalNoteMutation, useSendMessageMutation } from '@/apis/services/inbox';
import HandleErrors from '@/utils/handleErrors';
import useVoiceRecorder from './useVoiceRecorder';

export interface ComposerAttachment {
  kind: 'image' | 'document';
  file: UploadFile;
  size?: number;
}

interface UseComposerParams {
  conversation: ConversationDetail;
  replyTo: ThreadMessage | null;
  onSent: () => void;
}

/** Composer state: text, note mode, attachment, voice note, sender number and sending. */
export default function useComposer({ conversation, replyTo, onSent }: UseComposerParams) {
  const [text, setText] = useState('');
  const [isNoteMode, setIsNoteMode] = useState(false);
  const [attachment, setAttachment] = useState<ComposerAttachment | null>(null);
  const [quickReplyId, setQuickReplyId] = useState<ID | undefined>();
  const [pickedNumberId, setSenderNumberId] = useState<ID | undefined>();
  const [sendMessage, { isLoading: isSendingMessage }] = useSendMessageMutation();
  const [addNote, { isLoading: isSendingNote }] = useAddInternalNoteMutation();
  const voice = useVoiceRecorder();

  const numbers = conversation.senderNumbers;
  const hasNumberChoice = conversation.channel === 'WHATSAPP' && numbers.length > 1;

  /** The picked number, else the clinic's default (or first) one. */
  const senderNumberId =
    pickedNumberId ?? (numbers.find((number) => number.isDefault) ?? numbers[0])?.id;

  const reset = () => {
    setText('');
    setAttachment(null);
    setQuickReplyId(undefined);
    onSent();
  };

  const send = async () => {
    const content = text.trim();
    try {
      if (isNoteMode) {
        if (!content) return;
        await addNote({ conversationId: conversation.id, content }).unwrap();
        reset();
        return;
      }
      if (!content && !attachment) return;
      await sendMessage({
        conversationId: conversation.id,
        type: attachment?.kind ?? 'text',
        content,
        replyToId: replyTo?.id,
        senderNumberId: hasNumberChoice ? senderNumberId : undefined,
        file: attachment?.file,
        quickReplyId,
      }).unwrap();
      reset();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const sendVoice = async () => {
    const recording = await voice.stop();
    if (!recording) return;
    try {
      await sendMessage({
        conversationId: conversation.id,
        type: 'audio',
        content: '',
        replyToId: replyTo?.id,
        senderNumberId: hasNumberChoice ? senderNumberId : undefined,
        durationSec: recording.durationSec,
        file: { uri: recording.uri, name: `voice-${Date.now()}.m4a`, type: 'audio/m4a' },
      }).unwrap();
      onSent();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const pickImage = async (source: 'library' | 'camera') => {
    if (source === 'camera') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        HandleErrors(t('INBOX_CAMERA_PERMISSION_DENIED'));
        return;
      }
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setAttachment({
      kind: 'image',
      size: asset.fileSize,
      file: {
        uri: asset.uri,
        name: asset.fileName ?? `image-${Date.now()}.jpg`,
        type: asset.mimeType ?? 'image/jpeg',
      },
    });
  };

  const pickDocument = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setAttachment({
      kind: 'document',
      size: asset.size,
      file: {
        uri: asset.uri,
        name: asset.name,
        type: asset.mimeType ?? 'application/octet-stream',
      },
    });
  };

  const applyQuickReply = (reply: QuickReply) => {
    setText(reply.content);
    setQuickReplyId(reply.id);
  };

  return {
    text,
    setText: (value: string) => {
      setText(value);
      if (!value) setQuickReplyId(undefined);
    },
    isNoteMode,
    setIsNoteMode,
    attachment,
    clearAttachment: () => setAttachment(null),
    pickImage,
    pickDocument,
    applyQuickReply,
    hasNumberChoice,
    senderNumber: numbers.find((number) => number.id === senderNumberId),
    senderNumberId,
    setSenderNumberId,
    voice,
    send,
    sendVoice,
    isSending: isSendingMessage || isSendingNote,
    canSend: isNoteMode ? !!text.trim() : !!text.trim() || !!attachment,
  };
}
