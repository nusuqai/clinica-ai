import { ReactNode } from 'react';
import { Keyboard, TouchableOpacity, View } from 'react-native';
import { useNavigation } from 'expo-router';
import { Icon, Logo, Text, ThemedView } from '@/components/shared/ui';
import GLOBAL_STYLES from '@/constants/GlobalStyles';
import styles from './styles';

interface NavigationHeaderProps {
  title?: string;
  /** False when the title is runtime data (a patient's name) rather than a key. */
  isTitleTranslated?: boolean;
  hasBackArrow?: boolean;
  hasLogo?: boolean;
  /** Screen-provided actions (`options.headerRight`). */
  right?: ReactNode;
  onPress?: () => void;
}

/** Stack header: back button, centered title (or logo), optional actions at the end. */
export default function NavigationHeader({
  title = '',
  isTitleTranslated = true,
  hasBackArrow = true,
  hasLogo = false,
  right,
  onPress = () => {},
}: NavigationHeaderProps) {
  const navigation = useNavigation();
  const isBackButtonVisible = hasBackArrow && navigation.canGoBack();

  return (
    <ThemedView style={styles.headerStyle}>
      <TouchableOpacity
        disabled={!isBackButtonVisible}
        style={[styles.iconButton, !isBackButtonVisible && styles.hiddenStyle]}
        onPress={navigation.goBack}
        accessibilityRole="button"
        accessibilityLabel="Back"
      >
        <View style={GLOBAL_STYLES.flipInArabic}>
          <Icon name="chevronLeft" size={22} color="primary" />
        </View>
      </TouchableOpacity>

      <View style={styles.center}>
        {!!title && !hasLogo && (
          <TouchableOpacity
            onPress={() => {
              onPress();
              Keyboard.dismiss();
            }}
          >
            <Text
              size={16}
              fontFamily="font700"
              numberOfLines={1}
              autoTranslate={isTitleTranslated}
            >
              {title}
            </Text>
          </TouchableOpacity>
        )}
        {!!hasLogo && <Logo width={44} height={44} />}
      </View>

      <View style={styles.rightSlot}>{right}</View>
    </ThemedView>
  );
}
