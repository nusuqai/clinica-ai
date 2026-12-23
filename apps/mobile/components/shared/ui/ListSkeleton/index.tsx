import { View } from 'react-native';
import Skeleton from '@/components/shared/ui/Skeleton/Skeleton';
import Spacing from '@/constants/Spacing';
import { ListSkeletonProps } from './types';
import styles from './styles';

/** Placeholder rows shaped like `ListRow`, shown while a list loads. */
export default function ListSkeleton({
  rows = 6,
  variant = 'card',
  hasAvatar = true,
}: ListSkeletonProps) {
  return (
    <View style={[styles.container, variant === 'row' && styles.rowContainer]}>
      {Array.from({ length: rows }, (_, index) => (
        <View key={index} style={[styles.row, variant === 'card' && styles.card]}>
          {hasAvatar && <Skeleton isCircle height={Spacing.x11} />}
          <View style={styles.lines}>
            <Skeleton width="55%" height={14} />
            <Skeleton width="80%" height={11} />
          </View>
        </View>
      ))}
    </View>
  );
}
