import { useMemo, useState } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useGetQuickRepliesQuery } from '@/apis/services/inbox';
import {
  Badge,
  EmptyState,
  Icon,
  ListSkeleton,
  QueryState,
  SearchBar,
  Text,
} from '@/components/shared/ui';
import useSession from '@/hooks/useSession';
import InboxSheet from '../InboxSheet';
import { QuickReplyPickerProps } from './types';
import styles from './styles';

/** Pick a saved reply to insert into the composer (opened by typing "/"). */
export default function QuickReplyPicker({ isVisible, onClose, onPick }: QuickReplyPickerProps) {
  const router = useRouter();
  const { can } = useSession();
  const [search, setSearch] = useState('');
  const { data, isLoading, isError, refetch } = useGetQuickRepliesQuery(undefined, {
    skip: !isVisible,
  });

  const replies = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return data ?? [];
    return (data ?? []).filter(
      (reply) =>
        reply.title.toLowerCase().includes(query) ||
        reply.content.toLowerCase().includes(query) ||
        reply.category?.toLowerCase().includes(query)
    );
  }, [data, search]);

  return (
    <InboxSheet isVisible={isVisible} onClose={onClose} title="INBOX_QUICK_REPLIES">
      <SearchBar placeholder="INBOX_SEARCH_QUICK_REPLIES" onSearch={setSearch} />
      <QueryState
        isLoading={isLoading}
        isError={isError}
        isEmpty={!replies.length}
        onRetry={refetch}
        isCompact
        loading={<ListSkeleton rows={4} variant="row" hasAvatar={false} />}
        empty={
          <EmptyState
            icon="zap"
            title={search ? 'NO_RESULTS' : 'INBOX_NO_QUICK_REPLIES'}
            isCompact
            action={
              !search && can('quick_replies')
                ? {
                    title: 'INBOX_ADD_QUICK_REPLY',
                    onPress: () => {
                      onClose();
                      router.push('/inbox/quick-replies/new');
                    },
                  }
                : undefined
            }
          />
        }
      >
        <View style={styles.list}>
          {replies.map((reply) => (
            <TouchableOpacity
              key={reply.id}
              style={styles.item}
              onPress={() => onPick(reply)}
              accessibilityRole="button"
              accessibilityLabel={reply.title}
            >
              <View style={styles.titleRow}>
                <Text
                  variant="md"
                  fontFamily="font700"
                  autoTranslate={false}
                  numberOfLines={1}
                  style={styles.title}
                >
                  {reply.title}
                </Text>
                {!!reply.mediaUrl && <Icon name="image" size={14} color="caption" />}
                {!!reply.category && (
                  <Badge label={reply.category} autoTranslate={false} size="sm" />
                )}
              </View>
              <Text variant="sm" color="body" autoTranslate={false} numberOfLines={2}>
                {reply.content}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </QueryState>
    </InboxSheet>
  );
}
