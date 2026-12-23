import { View } from 'react-native';
import { Badge } from '@/components/shared/ui';
import { RowBadge, RowBadgesProps } from './types';
import styles from './styles';

/** A wrapping row of small badges under a list row's text (skips falsy entries). */
export default function RowBadges({ badges }: RowBadgesProps) {
  const shown = badges.filter((badge): badge is RowBadge => !!badge);
  if (!shown.length) return null;
  return (
    <View style={styles.row}>
      {shown.map((badge) => (
        <Badge
          key={badge.label}
          label={badge.label}
          tone={badge.tone}
          size="sm"
          autoTranslate={badge.autoTranslate ?? true}
        />
      ))}
    </View>
  );
}
