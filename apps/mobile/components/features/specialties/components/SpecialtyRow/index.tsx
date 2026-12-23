import { View } from 'react-native';
import { t } from 'i18next';
import { Icon, IconButton, ListRow } from '@/components/shared/ui';
import { SpecialtyRowProps } from './types';
import styles from './styles';

/** One specialty with its doctors count, rename and delete. */
export default function SpecialtyRow({ specialty, onRename, onDelete }: SpecialtyRowProps) {
  return (
    <ListRow
      isCard
      leading={
        <View style={styles.icon}>
          <Icon name="stethoscope" size={18} color="action" />
        </View>
      }
      title={specialty.name}
      meta={`${specialty.doctorsCount} ${t('SPECIALTIES_DOCTORS_SUFFIX')}`}
      trailing={
        <View style={styles.actions}>
          <IconButton icon="pencil" accessibilityLabel="RENAME" onPress={onRename} />
          <IconButton icon="trash2" tone="danger" accessibilityLabel="DELETE" onPress={onDelete} />
        </View>
      }
    />
  );
}
