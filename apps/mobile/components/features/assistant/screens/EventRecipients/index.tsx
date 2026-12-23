import { Fragment, useState } from 'react';
import { View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { t } from 'i18next';
import { ID } from '@/apis/@types/common';
import {
  useGetStaffAssistantQuery,
  useSetEventRecipientsMutation,
} from '@/apis/services/assistant';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { Badge, Button, EmptyState, ListSkeleton, QueryState, Text } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import { ChoiceRow } from '@/components/features/team';
import useSession from '@/hooks/useSession';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { isRoutableEvent, ROUTABLE_EVENTS } from '../../constants';
import styles from './styles';

/** `/assistant/events/[event]`: which members receive one clinic event. */
export default function EventRecipients() {
  const router = useRouter();
  const { event } = useLocalSearchParams<{ event: string }>();
  const { isAdmin } = useSession();
  const isValidEvent = isRoutableEvent(event);
  const { data, isLoading, isError, refetch } = useGetStaffAssistantQuery(undefined, {
    skip: !isAdmin || !isValidEvent,
  });
  const [setRecipients, { isLoading: isSaving }] = useSetEventRecipientsMutation();
  /** Local edits; null until the admin changes something (then the saved list is the base). */
  const [draft, setDraft] = useState<ID[] | null>(null);
  const eventMeta = ROUTABLE_EVENTS.find((item) => item.event === event);
  const savedIds = data?.eventRecipients.find((item) => item.event === event)?.memberIds;

  const selected = draft ?? savedIds ?? [];

  if (!isAdmin || !isValidEvent) {
    return (
      <ScreenWrapper variant="main" justifyContent="center">
        {isAdmin ? (
          <EmptyState icon="circleAlert" title="ASSISTANT_EVENT_NOT_FOUND" />
        ) : (
          <EmptyState
            icon="lock"
            title="ASSISTANT_ADMIN_ONLY_TITLE"
            description="ASSISTANT_ADMIN_ONLY_DESCRIPTION"
          />
        )}
      </ScreenWrapper>
    );
  }

  const members = data?.members ?? [];
  const isAllSelected = members.length > 0 && selected.length === members.length;

  const toggle = (id: ID) =>
    setDraft(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);

  const save = async () => {
    try {
      await setRecipients({ event, memberIds: selected }).unwrap();
      showSuccessMsg({ msg: t('SAVED_SUCCESSFULLY') });
      router.back();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  return (
    <ScreenWrapper variant="main" isScrollable>
      {!!eventMeta && <Stack.Screen options={{ title: t(eventMeta.label) }} />}
      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        isEmpty={!members.length}
        empty={<EmptyState icon="users" title="ASSISTANT_NO_MEMBERS" />}
        loading={<ListSkeleton rows={5} variant="row" />}
      >
        <SectionCard
          title="ASSISTANT_RECIPIENTS"
          subtitle="ASSISTANT_RECIPIENTS_SUBTITLE"
          action={
            isAllSelected
              ? { title: 'ASSISTANT_CLEAR_ALL', onPress: () => setDraft([]) }
              : {
                  title: 'ASSISTANT_SELECT_ALL',
                  onPress: () => setDraft(members.map((member) => member.memberId)),
                }
          }
        >
          <Text variant="sm" color="caption" autoTranslate={false} style={styles.hint}>
            {`${selected.length} ${t('ASSISTANT_RECIPIENTS_COUNT_SUFFIX')}`}
          </Text>
          {members.map((member, index) => (
            <Fragment key={member.memberId}>
              {index > 0 && <View style={styles.divider} />}
              <ChoiceRow
                label={member.fullName}
                description={
                  !member.assistantEnabled
                    ? t('ASSISTANT_MEMBER_DISABLED_HINT')
                    : !member.whatsappLinked
                      ? t('ASSISTANT_MEMBER_NOT_LINKED_HINT')
                      : undefined
                }
                isSelected={selected.includes(member.memberId)}
                onPress={() => toggle(member.memberId)}
                trailing={
                  member.whatsappLinked ? (
                    <Badge label="ASSISTANT_WHATSAPP_LINKED" tone="success" size="sm" />
                  ) : undefined
                }
              />
            </Fragment>
          ))}
        </SectionCard>
        <Button title="SAVE_CHANGES" onPress={() => void save()} isLoading={isSaving} />
      </QueryState>
    </ScreenWrapper>
  );
}
