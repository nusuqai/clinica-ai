import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { t } from 'i18next';
import { useGetTeamMemberOptionsQuery } from '@/apis/services/lookups';
import { Avatar, EmptyState, ListSkeleton, QueryState, SearchBar } from '@/components/shared/ui';
import Spacing from '@/constants/Spacing';
import SelectRow from '../SelectRow';
import { TeamMemberListProps } from './types';
import styles from './styles';

const ROLE_KEYS: Record<string, string> = {
  ADMIN: 'ROLE_ADMIN',
  STAFF: 'ROLE_STAFF',
  DOCTOR: 'ROLE_DOCTOR',
};

/** Searchable teammate picker used by the assign and escalate sheets. */
export default function TeamMemberList({ selectedId, onSelect, isEnabled }: TeamMemberListProps) {
  const [search, setSearch] = useState('');
  const { data, isLoading, isError, refetch } = useGetTeamMemberOptionsQuery(undefined, {
    skip: !isEnabled,
  });

  const members = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return data ?? [];
    return (data ?? []).filter((member) => member.fullName.toLowerCase().includes(query));
  }, [data, search]);

  return (
    <View style={styles.list}>
      {(data?.length ?? 0) > 6 && (
        <SearchBar placeholder="INBOX_SEARCH_TEAMMATE" onSearch={setSearch} />
      )}
      <QueryState
        isLoading={isLoading}
        isError={isError}
        isEmpty={!members.length}
        onRetry={refetch}
        isCompact
        loading={<ListSkeleton rows={3} variant="row" />}
        empty={<EmptyState icon="users" title="INBOX_NO_TEAMMATES" isCompact />}
      >
        {members.map((member) => (
          <SelectRow
            key={member.id}
            title={member.fullName}
            subtitle={ROLE_KEYS[member.role] ? t(ROLE_KEYS[member.role]) : undefined}
            leading={<Avatar name={member.fullName} size={Spacing.x9} />}
            isSelected={member.id === selectedId}
            onPress={() => onSelect(member.id)}
          />
        ))}
      </QueryState>
    </View>
  );
}
