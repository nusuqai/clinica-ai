import { View } from 'react-native';
import { Input, Text } from '@/components/shared/ui';
import { InputSize } from '@/components/shared/ui/Input/types';
import CheckRow from '../CheckRow';
import { BranchPricesFieldProps } from './types';
import styles from './styles';

/**
 * Branch selection with an optional own price per branch (services, packages).
 * With `allBranches` every branch is listed and only the override is edited.
 */
export default function BranchPricesField({
  branches,
  allBranches,
  value,
  onChange,
  error,
}: BranchPricesFieldProps) {
  const entry = (branchId: string) => value.find((item) => item.branchId === branchId);

  const toggle = (branchId: string) => {
    onChange(
      entry(branchId)
        ? value.filter((item) => item.branchId !== branchId)
        : [...value, { branchId, price: '' }]
    );
  };

  const setPrice = (branchId: string, price: string) => {
    const exists = !!entry(branchId);
    onChange(
      exists
        ? value.map((item) => (item.branchId === branchId ? { ...item, price } : item))
        : [...value, { branchId, price }]
    );
  };

  if (!branches.length) {
    return (
      <Text variant="sm" color="caption">
        CATALOG_NO_BRANCHES_AVAILABLE
      </Text>
    );
  }

  return (
    <View style={styles.list}>
      {branches.map((branch) => {
        const selected = entry(branch.id);
        const isIncluded = allBranches || !!selected;
        return (
          <View key={branch.id} style={styles.branch}>
            {allBranches ? (
              <Text variant="md" autoTranslate={false} style={styles.name}>
                {branch.name}
              </Text>
            ) : (
              <CheckRow
                label={branch.name}
                checked={!!selected}
                onPress={() => toggle(branch.id)}
              />
            )}
            {isIncluded && (
              <Input
                size={InputSize.sm}
                value={selected?.price ?? ''}
                onChangeText={(price) => setPrice(branch.id, price)}
                placeholder={allBranches ? 'CATALOG_BASE_PRICE' : 'CATALOG_BRANCH_PRICE_OPTIONAL'}
                keyboardType="decimal-pad"
                isPlaceholderDotsHidden
                accessibilityLabel={branch.name}
              />
            )}
          </View>
        );
      })}
      {!!error && (
        <Text variant="xsm" color="danger">
          {error}
        </Text>
      )}
    </View>
  );
}
