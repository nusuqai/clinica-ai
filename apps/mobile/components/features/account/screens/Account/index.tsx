import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useGetMyProfileQuery } from '@/apis/services/account';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Avatar,
  Badge,
  Button,
  Icon,
  InfoRow,
  ListSkeleton,
  QueryState,
  SegmentedControl,
  Text,
} from '@/components/shared/ui';
import { SectionCard, showConfirm } from '@/components/shared/wrappers';
import Spacing from '@/constants/Spacing';
import useSession from '@/hooks/useSession';
import { formatDate, formatNumber } from '@/utils/format';
import { theme } from '@/utils/getTheme';
import logoutHandler from '@/utils/logoutHandler';
import switchTheme from '@/utils/switchTheme';
import styles from './styles';

const ROLE_LABEL = { ADMIN: 'ROLE_ADMIN', STAFF: 'ROLE_STAFF', DOCTOR: 'ROLE_DOCTOR' } as const;

/** My account: profile, app language and appearance, sign out. */
export default function Account() {
  const router = useRouter();
  const { i18n } = useTranslation();
  const { user, isDoctor } = useSession();
  const { data: profile, isLoading, isError, refetch } = useGetMyProfileQuery();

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

  const name = profile?.fullName ?? user?.fullName ?? '';

  return (
    <ScreenWrapper variant="main" isScrollable style={styles.screen}>
      <View style={styles.profileCard}>
        <Avatar name={name} uri={user?.avatarUrl} size={Spacing.x14 + Spacing.x4} />
        <Text variant="H3" autoTranslate={false} isCentered>
          {name}
        </Text>
        {!!user && <Badge label={ROLE_LABEL[user.role]} tone="primary" />}
      </View>

      <SectionCard
        title="PROFILE_DETAILS"
        action={{ title: 'EDIT', icon: 'pencil', onPress: () => router.push('/account/edit') }}
      >
        <QueryState
          isLoading={isLoading}
          isError={isError}
          onRetry={refetch}
          isCompact
          loading={<ListSkeleton rows={3} variant="row" hasAvatar={false} />}
        >
          <InfoRow label="EMAIL" icon="mail" value={profile?.email} />
          <InfoRow label="PHONE" icon="phone" value={profile?.phone} />
          <InfoRow label="CLINIC" icon="building2" value={profile?.clinicName} />
          <InfoRow label="JOINED_ON" icon="calendarDays" value={formatDate(profile?.createdAt)} />
          {isDoctor && (
            <>
              <InfoRow
                label="TOTAL_APPOINTMENTS"
                icon="calendarCheck"
                value={formatNumber(profile?.appointmentsCount)}
              />
              <InfoRow label="BIO" value={profile?.bio} isStacked />
              <InfoRow label="MY_SERVICES" isStacked>
                <View style={styles.services}>
                  {profile?.services.length ? (
                    profile.services.map((service) => (
                      <Badge
                        key={service.id}
                        label={service.name}
                        autoTranslate={false}
                        size="md"
                      />
                    ))
                  ) : (
                    <Text variant="sm" color="caption">
                      NO_SERVICES_ASSIGNED
                    </Text>
                  )}
                </View>
              </InfoRow>
            </>
          )}
        </QueryState>
      </SectionCard>

      <SectionCard title="PREFERENCES">
        <View style={styles.preference}>
          <View style={styles.preferenceLabel}>
            <Icon name="languages" size={18} color="action" />
            <Text variant="md" fontFamily="font500">
              LANGUAGE
            </Text>
          </View>
          <SegmentedControl
            value={i18n.language === 'en' ? 'en' : 'ar'}
            onChange={(lang) => i18n.changeLanguage(lang)}
            options={[
              { value: 'ar', label: 'LANGUAGE_ARABIC' },
              { value: 'en', label: 'LANGUAGE_ENGLISH' },
            ]}
          />
        </View>
        <View style={styles.preference}>
          <View style={styles.preferenceLabel}>
            <Icon name={theme === 'dark' ? 'moon' : 'sun'} size={18} color="action" />
            <Text variant="md" fontFamily="font500">
              APPEARANCE
            </Text>
          </View>
          <SegmentedControl
            value={theme}
            onChange={(scheme) => scheme !== theme && switchTheme(scheme)}
            options={[
              { value: 'light', label: 'THEME_LIGHT' },
              { value: 'dark', label: 'THEME_DARK' },
            ]}
          />
        </View>
      </SectionCard>

      <Button
        title="LOG_OUT"
        variant="outlined"
        prefix={<Icon name="logOut" size={18} color="danger" />}
        onPress={logout}
      />
    </ScreenWrapper>
  );
}
