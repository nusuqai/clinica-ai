import { View } from 'react-native';
import { ThemedView } from '@/components/shared/ui';
import GLOBAL_STYLES from '@/constants/GlobalStyles';
import { ListScreenProps } from './types';
import styles from './styles';

/**
 * Layout for screens built around one virtualized list. Unlike ScreenWrapper
 * it does not wrap content in a ScrollView, so FlashList can virtualize.
 * Give the list `contentContainerStyle={LIST_CONTENT_STYLE}` (or the
 * tab variant) so its last rows clear the floating tab bar / FAB.
 */
export default function ListScreen({ header, children, floating }: ListScreenProps) {
  return (
    <ThemedView style={GLOBAL_STYLES.fullSize}>
      {header}
      <View style={styles.list}>{children}</View>
      {floating}
    </ThemedView>
  );
}

export { LIST_CONTENT_STYLE, TAB_LIST_CONTENT_STYLE } from './styles';
