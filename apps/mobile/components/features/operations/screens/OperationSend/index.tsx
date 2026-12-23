import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { t } from 'i18next';
import { OperationMessageKind } from '@/apis/services/operations/types';
import {
  useGetOperationMessagePreviewQuery,
  useGetOperationQuery,
  useSendOperationMessageMutation,
} from '@/apis/services/operations';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Button,
  EmptyState,
  Icon,
  Input,
  ListSkeleton,
  QueryState,
  Text,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { MESSAGE_KINDS } from '../../constants';
import styles from './styles';

/** "إرسال للمريض" on WhatsApp: details / pre-op / post-op / custom, with editable text. */
export default function OperationSend() {
  const router = useRouter();
  const { id, kind = 'CUSTOM' } = useLocalSearchParams<{
    id: string;
    kind?: OperationMessageKind;
  }>();
  const { can } = useSession();
  const canManage = can('operations');
  const isCustom = kind === 'CUSTOM';
  const operationQuery = useGetOperationQuery(id, { skip: !canManage });
  const preview = useGetOperationMessagePreviewQuery(
    { id, kind },
    { skip: isCustom || !canManage }
  );
  const [sendMessage, { isLoading: isSending }] = useSendOperationMessageMutation();
  // The user's edits; until then the generated preview is shown.
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? preview.data?.text ?? '';
  const kindLabel = MESSAGE_KINDS.find((item) => item.key === kind)?.label ?? 'OPS_MESSAGE_CUSTOM';

  const send = async () => {
    if (!text.trim()) return;
    try {
      await sendMessage({ id, body: { kind, text: text.trim() } }).unwrap();
      showSuccessMsg({ msg: t('OPS_MESSAGE_SENT') });
      router.back();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  if (!canManage) {
    return (
      <ScreenWrapper variant="main">
        <EmptyState
          icon="lock"
          title="OPS_NO_ACCESS_TITLE"
          description="NO_PERMISSIONS_DESCRIPTION"
        />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper variant="main" isScrollable style={styles.screen}>
      <QueryState
        isLoading={operationQuery.isLoading || (!isCustom && preview.isLoading)}
        isError={operationQuery.isError || (!isCustom && preview.isError)}
        onRetry={() => {
          void operationQuery.refetch();
          if (!isCustom) void preview.refetch();
        }}
        loading={<ListSkeleton rows={3} variant="row" hasAvatar={false} />}
      >
        <View style={styles.sections}>
          <SectionCard title={kindLabel} subtitle="OPS_MESSAGE_EDIT_HINT">
            <View style={styles.fields}>
              {!!operationQuery.data && (
                <View style={styles.recipient}>
                  <Icon name="messageCircle" size={16} color="success" />
                  <Text variant="sm" color="body" autoTranslate={false}>
                    {`${t('OPS_MESSAGE_TO')}: ${operationQuery.data.patient.fullName}`}
                  </Text>
                  {!!operationQuery.data.patient.phone && (
                    <Text variant="sm" color="caption" autoTranslate={false} style={styles.ltr}>
                      {operationQuery.data.patient.phone}
                    </Text>
                  )}
                </View>
              )}
              <Input
                label="OPS_MESSAGE_TEXT"
                placeholder="OPS_MESSAGE_PLACEHOLDER"
                value={text}
                onChange={setDraft}
                multiline
                inputStyle={styles.messageInput}
              />
            </View>
          </SectionCard>
          <Button
            title="SEND"
            prefix={<Icon name="send" size={16} color="onAction" />}
            disabled={!text.trim()}
            isLoading={isSending}
            onPress={() => void send()}
          />
        </View>
      </QueryState>
    </ScreenWrapper>
  );
}
