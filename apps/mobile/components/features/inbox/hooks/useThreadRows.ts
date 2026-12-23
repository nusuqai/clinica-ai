import { useMemo } from 'react';
import dayjs from 'dayjs';
import { t } from 'i18next';
import {
  ChatSession,
  ThreadEntry,
  ThreadInternalNote,
  ThreadMessage,
} from '@/apis/services/inbox/types';
import { formatDateTime } from '@/utils/format';
import { formatDayLabel } from '../utils';

export type ThreadRow =
  | { id: string; rowType: 'message'; message: ThreadMessage }
  | { id: string; rowType: 'note'; note: ThreadInternalNote }
  | { id: string; rowType: 'day'; label: string }
  | { id: string; rowType: 'session'; label: string };

interface UseThreadRowsParams {
  /** Newest first, as returned by the API. */
  entries: ThreadEntry[];
  sessions: ChatSession[];
  /** Older pages exist: don't close the oldest day / session yet. */
  hasMore: boolean;
}

const sessionOf = (entry: ThreadEntry) =>
  entry.entryType === 'MESSAGE' ? entry.sessionId : undefined;

/**
 * Turns thread entries into rows for an inverted list, inserting
 * "new session" and day dividers above the first entry of each.
 */
export default function useThreadRows({
  entries,
  sessions,
  hasMore,
}: UseThreadRowsParams): ThreadRow[] {
  return useMemo(() => {
    const sessionStart = new Map(sessions.map((session) => [session.id, session.startedAt]));
    const rows: ThreadRow[] = [];

    entries.forEach((entry, index) => {
      rows.push(
        entry.entryType === 'MESSAGE'
          ? { id: entry.id, rowType: 'message', message: entry }
          : { id: entry.id, rowType: 'note', note: entry }
      );

      const older = entries[index + 1];
      if (!older && hasMore) return;

      const sessionId = sessionOf(entry);
      if (sessionId) {
        // The older neighbour (skipping notes) belongs to another session.
        const olderMessage = entries
          .slice(index + 1)
          .find((item): item is ThreadMessage => item.entryType === 'MESSAGE');
        if ((!olderMessage && !hasMore) || (olderMessage && olderMessage.sessionId !== sessionId)) {
          const startedAt = sessionStart.get(sessionId) ?? entry.createdAt;
          rows.push({
            id: `session-${sessionId}`,
            rowType: 'session',
            label: `${t('INBOX_NEW_SESSION')} · ${formatDateTime(startedAt)}`,
          });
        }
      }

      if (!older || !dayjs(older.createdAt).isSame(entry.createdAt, 'day')) {
        rows.push({
          id: `day-${dayjs(entry.createdAt).format('YYYY-MM-DD')}`,
          rowType: 'day',
          label: formatDayLabel(entry.createdAt),
        });
      }
    });

    return rows;
  }, [entries, sessions, hasMore]);
}
