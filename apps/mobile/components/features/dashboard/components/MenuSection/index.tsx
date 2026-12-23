import { Fragment } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Icon, ListRow, Text } from '@/components/shared/ui';
import { MenuSectionProps } from './types';
import styles from './styles';

/** A titled group of navigation rows on the More screen. */
export default function MenuSection({ group }: MenuSectionProps) {
  const router = useRouter();

  return (
    <View style={styles.section}>
      <Text variant="xsm" color="caption" style={styles.title}>
        {group.title}
      </Text>
      <View style={styles.card}>
        {group.items.map((item, index) => (
          <Fragment key={item.key}>
            {index > 0 && <View style={styles.divider} />}
            <ListRow
              autoTranslate
              leading={
                <View style={styles.iconChip}>
                  <Icon name={item.icon} size={18} color="action" />
                </View>
              }
              title={item.label}
              subtitle={item.description}
              onPress={() => router.push(item.href)}
            />
          </Fragment>
        ))}
      </View>
    </View>
  );
}
