import { View } from 'react-native';
import { useGetWhatsappNumbersQuery } from '@/apis/services/whatsapp';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { Button, EmptyState, Icon, ListSkeleton, QueryState } from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import NumberCard from '../../components/NumberCard';
import StatusNotice from '../../components/StatusNotice';
import useWhatsappNumberActions from '../../hooks/useWhatsappNumberActions';
import styles from './styles';

/** The clinic's WhatsApp numbers: the official number (read-only) and WhatsApp Web numbers. */
export default function Configuration() {
  const { can } = useSession();
  const canView = can('whatsapp');
  const { data, isLoading, isError, refetch } = useGetWhatsappNumbersQuery(undefined, {
    skip: !canView,
  });
  const { addNumber, isCreating, relinkNumber, openActions } = useWhatsappNumberActions();

  if (!canView) {
    return (
      <ScreenWrapper variant="main">
        <EmptyState
          icon="shieldCheck"
          title="NO_PERMISSIONS_TITLE"
          description="NO_PERMISSIONS_DESCRIPTION"
        />
      </ScreenWrapper>
    );
  }

  const official = (data ?? []).filter((number) => number.provider === 'META_CLOUD');
  const webNumbers = (data ?? []).filter((number) => number.provider === 'EVOLUTION');

  return (
    <ScreenWrapper variant="main" isScrollable style={styles.screen}>
      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        loading={<ListSkeleton rows={3} />}
      >
        <View style={styles.content}>
          <SectionCard title="WA_OFFICIAL_NUMBER" subtitle="WA_OFFICIAL_NUMBER_SUBTITLE">
            {official.length ? (
              <View style={styles.list}>
                {official.map((number) => (
                  <NumberCard key={number.id} number={number} note="WA_MANAGED_BY_SUPPORT" />
                ))}
              </View>
            ) : (
              <StatusNotice tone="neutral" icon="shieldCheck" text="WA_OFFICIAL_NONE" />
            )}
          </SectionCard>

          <SectionCard title="WA_WEB_NUMBERS" subtitle="WA_WEB_NUMBERS_SUBTITLE">
            {webNumbers.length ? (
              <View style={styles.list}>
                {webNumbers.map((number) => (
                  <NumberCard
                    key={number.id}
                    number={number}
                    onMore={() => openActions(number)}
                    onRelink={() => relinkNumber(number)}
                  />
                ))}
              </View>
            ) : (
              <EmptyState
                isCompact
                icon="smartphone"
                title="WA_NO_WEB_NUMBERS"
                description="WA_NO_WEB_NUMBERS_DESCRIPTION"
              />
            )}
            <Button
              title={webNumbers.length ? 'WA_ADD_ANOTHER_NUMBER' : 'WA_LINK_NUMBER'}
              variant={webNumbers.length ? 'outlined' : 'primary'}
              prefix={
                <Icon
                  name={webNumbers.length ? 'plus' : 'qrCode'}
                  size={18}
                  color={webNumbers.length ? 'action' : 'onAction'}
                />
              }
              onPress={() => addNumber()}
              isLoading={isCreating}
            />
          </SectionCard>
        </View>
      </QueryState>
    </ScreenWrapper>
  );
}
