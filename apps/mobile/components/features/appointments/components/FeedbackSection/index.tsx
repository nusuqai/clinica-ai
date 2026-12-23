import { View } from 'react-native';
import { t } from 'i18next';
import { Icon, Text } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import { formatDate } from '@/utils/format';
import { FeedbackSectionProps } from './types';
import styles from './styles';

const STARS = [1, 2, 3, 4, 5];

/** The patient's rating and comment after the visit. */
export default function FeedbackSection({ feedback }: FeedbackSectionProps) {
  const rating = feedback.rating ?? 0;

  return (
    <SectionCard title="APPT_FEEDBACK_SECTION">
      {!!feedback.rating && (
        <View
          style={styles.stars}
          accessible
          accessibilityLabel={t('APPT_RATING_LABEL', { n: rating })}
        >
          {STARS.map((star) => (
            <Icon
              key={star}
              name="star"
              size={20}
              color={star <= rating ? 'warning' : 'disabled'}
            />
          ))}
          <Text variant="sm" color="caption" autoTranslate={false} style={styles.rating}>
            {`${rating}/5`}
          </Text>
        </View>
      )}
      {!!feedback.comment && (
        <Text variant="md" color="body" autoTranslate={false}>
          {feedback.comment}
        </Text>
      )}
      <Text variant="xsm" color="caption" autoTranslate={false}>
        {formatDate(feedback.createdAt)}
      </Text>
    </SectionCard>
  );
}
