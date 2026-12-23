import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { t } from 'i18next';
import { ID } from '@/apis/@types/common';
import { ThreadMessage } from '@/apis/services/inbox/types';
import {
  useCompleteReminderMutation,
  useGetConversationQuery,
  useGetMessagesInfiniteQuery,
  useMarkConversationReadMutation,
  useResolveEscalationMutation,
  useSetAiEnabledMutation,
} from '@/apis/services/inbox';
import { EmptyState, ErrorState, ListSkeleton, ThemedView } from '@/components/shared/ui';
import { FlashList, SheetAction, showActions } from '@/components/shared/wrappers';
import useInfiniteList from '@/hooks/useInfiniteList';
import useSession from '@/hooks/useSession';
import showSuccessMsg from '@/utils/showSuccessMsg';
import Composer from '../../components/Composer';
import ConversationSheets from '../../components/ConversationSheets';
import ImageViewer from '../../components/ImageViewer';
import InternalNoteBubble from '../../components/InternalNoteBubble';
import MessageBubble from '../../components/MessageBubble';
import MessageNoteSheet from '../../components/MessageNoteSheet';
import ThreadBanners from '../../components/ThreadBanners';
import ThreadDivider from '../../components/ThreadDivider';
import ThreadHeader from '../../components/ThreadHeader';
import useConversationActions from '../../hooks/useConversationActions';
import useThreadRows, { ThreadRow } from '../../hooks/useThreadRows';
import styles from './styles';

/** One conversation: header, banners, the message thread and the composer. */
export default function ConversationThread() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { can } = useSession();
  const conversationQuery = useGetConversationQuery(id);
  const conversation = conversationQuery.data;
  const list = useInfiniteList(useGetMessagesInfiniteQuery({ conversationId: id }));
  const rows = useThreadRows({
    entries: list.items,
    sessions: conversation?.sessions ?? [],
    hasMore: list.hasMore,
  });
  const actions = useConversationActions();
  const [replyTo, setReplyTo] = useState<ThreadMessage | null>(null);
  const [noteMessageId, setNoteMessageId] = useState<ID | null>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markRead] = useMarkConversationReadMutation();
  const [setAiEnabled, { isLoading: isTogglingAi }] = useSetAiEnabledMutation();
  const [resolveEscalation] = useResolveEscalationMutation();
  const [completeReminder] = useCompleteReminderMutation();

  const unreadCount = conversation?.unreadCount ?? 0;
  useEffect(() => {
    if (unreadCount > 0) void markRead(id);
  }, [id, unreadCount, markRead]);

  const toggleAi = async () => {
    const session = conversation?.currentSession;
    if (!session) return;
    try {
      await setAiEnabled({
        conversationId: id,
        sessionId: session.id,
        aiEnabled: !session.aiEnabled,
      }).unwrap();
      showSuccessMsg({ msg: t(session.aiEnabled ? 'INBOX_AI_PAUSED' : 'INBOX_AI_RESUMED') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const runBusy = async (targetId: string, action: () => Promise<unknown>, successKey: string) => {
    setBusyId(targetId);
    try {
      await action();
      showSuccessMsg({ msg: t(successKey) });
    } catch {
      // The error toast is shown by the API error middleware.
    } finally {
      setBusyId(null);
    }
  };

  const openMessageActions = useCallback(
    async (message: ThreadMessage) => {
      const items: SheetAction[] = [
        { key: 'reply', label: 'INBOX_REPLY', icon: 'reply' },
        { key: 'note', label: 'INBOX_ADD_NOTE', icon: 'stickyNote' },
      ];
      if (message.content) items.push({ key: 'copy', label: 'COPY', icon: 'copy' });
      items.push({ key: 'escalate', label: 'INBOX_ESCALATE', icon: 'flag' });

      const key = await showActions({ actions: items });
      if (key === 'reply') setReplyTo(message);
      if (key === 'note') setNoteMessageId(message.id);
      if (key === 'copy') {
        await Clipboard.setStringAsync(message.content);
        showSuccessMsg({ msg: t('COPIED') });
      }
      if (key === 'escalate' && conversation) {
        actions.openSheet({ key: 'escalate', conversation, messageId: message.id });
      }
    },
    [actions, conversation]
  );

  const renderRow = ({ item }: { item: ThreadRow }) => {
    switch (item.rowType) {
      case 'message':
        return (
          <View style={styles.item}>
            <MessageBubble
              message={item.message}
              onLongPress={(message) => void openMessageActions(message)}
              onOpenImage={setImageUri}
            />
          </View>
        );
      case 'note':
        return (
          <View style={styles.item}>
            <InternalNoteBubble note={item.note} />
          </View>
        );
      default:
        return <ThreadDivider label={item.label} variant={item.rowType} />;
    }
  };

  const renderThread = () => {
    if (list.isLoading) {
      return (
        <View style={styles.state}>
          <ListSkeleton rows={6} variant="row" />
        </View>
      );
    }
    if (list.isError) {
      return (
        <View style={styles.state}>
          <ErrorState onRetry={list.refresh} />
        </View>
      );
    }
    if (!rows.length) {
      return (
        <View style={styles.state}>
          <EmptyState
            icon="messageCircle"
            title="INBOX_NO_MESSAGES_TITLE"
            description="INBOX_NO_MESSAGES_DESCRIPTION"
          />
        </View>
      );
    }
    return (
      <FlashList
        data={rows}
        inverted
        isLoadingMore={list.isLoadingMore}
        onEndReached={list.loadMore}
        getItemType={(item) => item.rowType}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={styles.listContent}
        renderItem={renderRow}
      />
    );
  };

  return (
    <ThemedView style={styles.flex}>
      <ThreadHeader
        conversation={conversation}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/admin/inbox'))}
        onOpenMenu={() => conversation && void actions.openMenu(conversation)}
        onOpenPatient={
          conversation?.patientId && can('patients')
            ? () =>
                router.push({
                  pathname: '/patients/[id]',
                  params: { id: conversation.patientId as string },
                })
            : undefined
        }
        onToggleAi={() => void toggleAi()}
        isTogglingAi={isTogglingAi}
      />
      {conversationQuery.isError ? (
        <View style={styles.state}>
          <ErrorState onRetry={conversationQuery.refetch} />
        </View>
      ) : (
        <KeyboardAvoidingView behavior="padding" style={styles.flex}>
          {!!conversation && (
            <ThreadBanners
              escalations={conversation.escalations}
              reminders={conversation.reminders}
              busyId={busyId}
              onResolveEscalation={(escalationId) =>
                void runBusy(
                  escalationId,
                  () => resolveEscalation({ conversationId: id, escalationId }).unwrap(),
                  'INBOX_ESCALATION_RESOLVED'
                )
              }
              onCompleteReminder={(reminderId) =>
                void runBusy(
                  reminderId,
                  () => completeReminder({ conversationId: id, reminderId }).unwrap(),
                  'INBOX_REMINDER_COMPLETED'
                )
              }
            />
          )}
          <View style={styles.flex}>{renderThread()}</View>
          {!!conversation && (
            <Composer
              conversation={conversation}
              replyTo={replyTo}
              onClearReply={() => setReplyTo(null)}
            />
          )}
        </KeyboardAvoidingView>
      )}
      <ConversationSheets
        sheet={actions.sheet}
        isOpen={actions.isSheetOpen}
        onClose={actions.closeSheet}
      />
      <MessageNoteSheet
        isVisible={!!noteMessageId}
        onClose={() => setNoteMessageId(null)}
        conversationId={id}
        messageId={noteMessageId}
      />
      <ImageViewer uri={imageUri} onClose={() => setImageUri(null)} />
    </ThemedView>
  );
}
