import { Image, View } from 'react-native';
import Text from '@/components/shared/ui/Text/Base';
import Spacing from '@/constants/Spacing';
import { AvatarProps } from './types';
import styles from './styles';

/** Up to two initials, Arabic or Latin: "محمد علي" -> "مع". */
export function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '؟';
  const first = parts[0][0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return `${first}${last}`.toUpperCase();
}

/** Round avatar: the photo when there is one, otherwise the person's initials. */
export default function Avatar({ name, uri, size = Spacing.x11 }: AvatarProps) {
  const shape = { width: size, height: size, borderRadius: size / 2 };

  if (uri) {
    return <Image source={{ uri }} style={[styles.image, shape]} />;
  }

  return (
    <View style={[styles.fallback, shape]}>
      <Text
        size={Math.round(size * 0.36)}
        fontFamily="font700"
        color="primary"
        autoTranslate={false}
      >
        {getInitials(name)}
      </Text>
    </View>
  );
}
