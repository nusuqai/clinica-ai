import { View } from 'react-native';
import { useRouter } from 'expo-router';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { Avatar, Button, Icon, ListRow, Text } from '@/components/shared/ui';
import { showConfirm } from '@/components/shared/wrappers';
import Spacing from '@/constants/Spacing';
import useSession from '@/hooks/useSession';
import logoutHandler from '@/utils/logoutHandler';
import MenuSection from '../../components/MenuSection';
import { ADMIN_MENU, DOCTOR_MENU, filterMenu } from '../../menu';
import styles from './styles';

const ROLE_LABEL = { ADMIN: 'ROLE_ADMIN', STAFF: 'ROLE_STAFF', DOCTOR: 'ROLE_DOCTOR' } as const;

/** "More" tab: the account card and every section that is not a bottom tab. */
function More({ variant }: { variant: 'admin' | 'doctor' }) {
  const router = useRouter();
  const { user } = useSession();
  const groups = filterMenu(variant === 'doctor' ? DOCTOR_MENU : ADMIN_MENU, user);

  const logout = async () => {
    const { confirmed } = await showConfirm({
      title: 'LOG_OUT',
      description: 'LOG_OUT_CONFIRM',
      confirmTitle: 'LOG_OUT',
      isDestructive: true,
    });
    if (!confirmed) return;
    await logoutHandler();
    router.replace('/(auth)/login');
  };

  return (
    <ScreenWrapper variant="main" isScrollable style={styles.screen}>
      <Text variant="H2">TAB_MORE</Text>

      <View style={styles.accountCard}>
        <ListRow
          leading={<Avatar name={user?.fullName ?? ''} uri={user?.avatarUrl} size={Spacing.x13} />}
          title={user?.fullName ?? ''}
          subtitle={user?.email}
          footer={
            <Text variant="xsm" color="primary">
              {user ? ROLE_LABEL[user.role] : ''}
            </Text>
          }
          onPress={() => router.push('/account')}
        />
      </View>

      {groups.map((group) => (
        <MenuSection key={group.title} group={group} />
      ))}

      <MenuSection
        group={{
          title: 'MENU_GROUP_ACCOUNT',
          items: [{ key: 'account', label: 'MY_ACCOUNT', icon: 'circleUser', href: '/account' }],
        }}
      />

      <Button
        title="LOG_OUT"
        variant="outlined"
        prefix={<Icon name="logOut" size={18} color="danger" />}
        onPress={logout}
      />
    </ScreenWrapper>
  );
}

export function AdminMore() {
  return <More variant="admin" />;
}

export function DoctorMore() {
  return <More variant="doctor" />;
}
