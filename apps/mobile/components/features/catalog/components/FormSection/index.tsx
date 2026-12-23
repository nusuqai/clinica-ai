import { View } from 'react-native';
import { SectionCard } from '@/components/shared/wrappers';
import { FormSectionProps } from './types';
import styles from './styles';

/** One titled group of a long form, with evenly spaced fields. */
export default function FormSection({ title, hint, children }: FormSectionProps) {
  return (
    <SectionCard title={title} subtitle={hint}>
      <View style={styles.fields}>{children}</View>
    </SectionCard>
  );
}
