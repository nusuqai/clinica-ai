import { useMemo, useState } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { t } from 'i18next';
import { ID } from '@/apis/@types/common';
import { useGetApprovedTemplatesQuery, useSendTemplateMutation } from '@/apis/services/inbox';
import { Button, EmptyState, Input, ListSkeleton, QueryState, Text } from '@/components/shared/ui';
import showSuccessMsg from '@/utils/showSuccessMsg';
import useResetOnOpen from '../../hooks/useResetOnOpen';
import InboxSheet from '../InboxSheet';
import { TemplateSheetProps } from './types';
import styles from './styles';

/** Fills {{n}} placeholders with the typed values (empty ones stay visible). */
const renderBody = (body: string, values: string[]) =>
  body.replace(/\{\{(\d+)\}\}/g, (match, index) => values[Number(index) - 1] || match);

/** Send an approved WhatsApp template when the 24h window has closed. */
export default function TemplateSheet({
  isVisible,
  onClose,
  conversationId,
  senderNumberId,
}: TemplateSheetProps) {
  const [templateId, setTemplateId] = useState<ID | null>(null);
  const [values, setValues] = useState<string[]>([]);
  const { data, isLoading, isError, refetch } = useGetApprovedTemplatesQuery(conversationId, {
    skip: !isVisible,
  });
  const [sendTemplate, { isLoading: isSending }] = useSendTemplateMutation();
  const template = useMemo(() => data?.find((item) => item.id === templateId), [data, templateId]);

  useResetOnOpen(isVisible, () => {
    setTemplateId(null);
    setValues([]);
  });

  const isComplete =
    !!template &&
    Array.from({ length: template.variableCount }).every((_, index) => !!values[index]?.trim());

  const send = async () => {
    if (!template || !isComplete) return;
    try {
      await sendTemplate({
        conversationId,
        templateId: template.id,
        variables: values.slice(0, template.variableCount).map((value) => value.trim()),
        senderNumberId,
      }).unwrap();
      showSuccessMsg({ msg: t('INBOX_TEMPLATE_SENT') });
      onClose();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  return (
    <InboxSheet
      isVisible={isVisible}
      onClose={onClose}
      title="INBOX_SEND_TEMPLATE"
      footer={
        <Button
          title="SEND"
          isFullWidth
          isLoading={isSending}
          disabled={!isComplete}
          onPress={() => void send()}
        />
      }
    >
      <Text variant="sm" color="caption">
        INBOX_TEMPLATE_HINT
      </Text>
      <QueryState
        isLoading={isLoading}
        isError={isError}
        isEmpty={!data?.length}
        onRetry={refetch}
        isCompact
        loading={<ListSkeleton rows={3} variant="row" hasAvatar={false} />}
        empty={
          <EmptyState
            icon="fileText"
            title="INBOX_NO_TEMPLATES"
            description="INBOX_NO_TEMPLATES_DESCRIPTION"
            isCompact
          />
        }
      >
        <View style={styles.list}>
          {data?.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.item, item.id === templateId && styles.itemActive]}
              onPress={() => {
                setTemplateId(item.id);
                setValues([]);
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: item.id === templateId }}
            >
              <Text variant="md" fontFamily="font700" autoTranslate={false}>
                {`${item.name} · ${item.language}`}
              </Text>
              <Text variant="sm" color="body" autoTranslate={false} numberOfLines={3}>
                {item.body}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </QueryState>

      {!!template && template.variableCount > 0 && (
        <View style={styles.variables}>
          {Array.from({ length: template.variableCount }).map((_, index) => (
            <Input
              key={index}
              label={`${t('INBOX_TEMPLATE_VARIABLE')} ${index + 1}`}
              placeholder="TYPE_HERE"
              value={values[index] ?? ''}
              onChange={(text) =>
                setValues((current) => {
                  const next = [...current];
                  next[index] = text;
                  return next;
                })
              }
            />
          ))}
        </View>
      )}

      {!!template && (
        <View style={styles.preview}>
          <Text variant="xsm" color="caption">
            INBOX_TEMPLATE_PREVIEW
          </Text>
          <Text variant="sm" color="heading" autoTranslate={false}>
            {renderBody(template.body, values)}
          </Text>
        </View>
      )}
    </InboxSheet>
  );
}
