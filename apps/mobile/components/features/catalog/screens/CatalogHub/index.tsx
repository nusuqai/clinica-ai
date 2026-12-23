import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ListScreen } from '@/components/shared/layout';
import { EmptyState, SegmentedControl } from '@/components/shared/ui';
import { SegmentOption } from '@/components/shared/ui/SegmentedControl/types';
import useSession from '@/hooks/useSession';
import OffersTab from '../../components/OffersTab';
import PackagesTab from '../../components/PackagesTab';
import ServicesTab from '../../components/ServicesTab';
import { CatalogTab } from '../../constants';
import styles from './styles';

/** `/catalog`: services, packages and offers in one place (tabs by permission). */
export default function CatalogHub() {
  const { can } = useSession();
  const { tab } = useLocalSearchParams<{ tab?: CatalogTab }>();

  const options = useMemo<SegmentOption<CatalogTab>[]>(() => {
    const list: SegmentOption<CatalogTab>[] = [];
    if (can('services')) {
      list.push({ value: 'services', label: 'CATALOG_TAB_SERVICES' });
      list.push({ value: 'packages', label: 'CATALOG_TAB_PACKAGES' });
    }
    if (can('offers')) list.push({ value: 'offers', label: 'CATALOG_TAB_OFFERS' });
    return list;
  }, [can]);

  const [selected, setSelected] = useState<CatalogTab | undefined>(tab);
  const active = options.find((option) => option.value === selected)?.value ?? options[0]?.value;

  if (!active) {
    return (
      <ListScreen>
        <EmptyState
          icon="lock"
          title="NO_PERMISSIONS_TITLE"
          description="NO_PERMISSIONS_DESCRIPTION"
        />
      </ListScreen>
    );
  }

  return (
    <ListScreen
      header={
        options.length > 1 ? (
          <View style={styles.header}>
            <SegmentedControl options={options} value={active} onChange={setSelected} />
          </View>
        ) : (
          <View style={styles.header} />
        )
      }
    >
      {active === 'services' && <ServicesTab />}
      {active === 'packages' && <PackagesTab />}
      {active === 'offers' && <OffersTab />}
    </ListScreen>
  );
}
