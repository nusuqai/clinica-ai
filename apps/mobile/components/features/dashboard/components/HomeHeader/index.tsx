import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Avatar, Text } from '@/components/shared/ui';
import Spacing from '@/constants/Spacing';
import useSession from '@/hooks/useSession';
import { HomeHeaderProps } from './types';
import styles from './styles';

/** Home tab header: clinic name, greeting, and the account avatar. */
export default function HomeHeader({ title, subtitle }: HomeHeaderProps) {
  const router = useRouter();
  const { user } = useSession();

  return (
    <View style={styles.container}>
      <View style={styles.text}>
        {!!user?.clinic.name && (
          <Text variant="xsm" color="caption" autoTranslate={false} numberOfLines={1}>
            {user.clinic.name}
          </Text>
        )}
        <Text variant="H2" autoTranslate={false} numberOfLines={1}>
          {title}
        </Text>
        {!!subtitle && (
          <Text variant="sm" color="caption">
            {subtitle}
          </Text>
        )}
      </View>
      <Pressable
        onPress={() => router.push('/account')}
        accessibilityRole="button"
        accessibilityLabel="Account"
      >
        <Avatar name={user?.fullName ?? ''} uri={user?.avatarUrl} size={Spacing.x12} />
      </Pressable>
    </View>
  );
}
