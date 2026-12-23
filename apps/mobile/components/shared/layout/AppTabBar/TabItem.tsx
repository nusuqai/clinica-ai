import { TouchableOpacity } from 'react-native';
import { Icon, Text } from '@/components/shared/ui';
import { iconsListType } from '@/@types/mainTypes';
import styles from './styles';

interface TabItemProps {
  icon: iconsListType;
  label: string;
  isFocused: boolean;
  onPress: () => void;
}

export default function TabItem({ icon, label, isFocused, onPress }: TabItemProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      style={styles.tab}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
    >
      <Icon name={icon} size={22} color={isFocused ? 'tabSelected' : 'tabDefault'} />
      <Text
        numberOfLines={1}
        size={10}
        fontFamily={isFocused ? 'font700' : 'font500'}
        color={isFocused ? 'heading' : 'caption'}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}
