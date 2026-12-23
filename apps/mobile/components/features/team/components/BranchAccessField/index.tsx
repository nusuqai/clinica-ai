import { View } from 'react-native';
import { useGetBranchOptionsQuery } from '@/apis/services/lookups';
import { EmptyState, ListSkeleton, QueryState, Text } from '@/components/shared/ui';
import ChoiceRow from '../ChoiceRow';
import { BranchAccessFieldProps } from './types';
import styles from './styles';

/** "All branches" or "Specific branches only" with a checkbox per branch. */
export default function BranchAccessField({ value, onChange, error }: BranchAccessFieldProps) {
  const branchesQuery = useGetBranchOptionsQuery();

  const toggleBranch = (id: string) =>
    onChange({
      allBranches: false,
      branchIds: value.branchIds.includes(id)
        ? value.branchIds.filter((branchId) => branchId !== id)
        : [...value.branchIds, id],
    });

  return (
    <View style={styles.container}>
      <ChoiceRow
        type="radio"
        label="ALL_BRANCHES"
        autoTranslate
        isSelected={value.allBranches}
        onPress={() => onChange({ ...value, allBranches: true })}
      />
      <ChoiceRow
        type="radio"
        label="TEAM_SPECIFIC_BRANCHES_ONLY"
        autoTranslate
        isSelected={!value.allBranches}
        onPress={() => onChange({ ...value, allBranches: false })}
      />
      {!value.allBranches && (
        <View style={styles.branches}>
          <QueryState
            isCompact
            isLoading={branchesQuery.isLoading}
            isError={branchesQuery.isError}
            onRetry={branchesQuery.refetch}
            isEmpty={!branchesQuery.data?.length}
            empty={<EmptyState isCompact icon="mapPin" title="TEAM_NO_BRANCHES_TO_PICK" />}
            loading={<ListSkeleton rows={2} variant="row" hasAvatar={false} />}
          >
            {branchesQuery.data?.map((branch) => (
              <ChoiceRow
                key={branch.id}
                label={branch.name}
                isSelected={value.branchIds.includes(branch.id)}
                onPress={() => toggleBranch(branch.id)}
              />
            ))}
          </QueryState>
        </View>
      )}
      {!!error && (
        <Text variant="sm" color="danger">
          {error}
        </Text>
      )}
    </View>
  );
}
