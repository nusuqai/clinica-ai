import { View } from 'react-native';
import { iconsColorType, textColorType } from '@/@types/mainTypes';
import { Icon, Text } from '@/components/shared/ui';
import { NoticeTone, StatusNoticeProps } from './types';
import styles from './styles';

const TONE_COLORS: Record<NoticeTone, { text: textColorType; icon: iconsColorType }> = {
  info: { text: 'info', icon: 'info' },
  success: { text: 'success', icon: 'success' },
  warning: { text: 'warning', icon: 'warning' },
  danger: { text: 'danger', icon: 'danger' },
  neutral: { text: 'body', icon: 'secondary' },
};

/** Soft colored banner with an icon: hints, warnings, link state. */
export default function StatusNotice({
  tone = 'info',
  icon = 'info',
  text,
  autoTranslate = true,
  children,
}: StatusNoticeProps) {
  const colors = TONE_COLORS[tone];

  return (
    <View style={[styles.notice, styles[tone]]} accessibilityRole="text">
      <Icon name={icon} size={18} color={colors.icon} />
      <View style={styles.body}>
        <Text variant="sm" color={colors.text} autoTranslate={autoTranslate}>
          {text}
        </Text>
        {children}
      </View>
    </View>
  );
}
