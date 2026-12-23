import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { APPOINTMENT_TEMPLATE_PURPOSES } from '@/apis/services/whatsapp/types';
import {
  useGetApprovedTemplatesQuery,
  useGetWhatsappAutomationQuery,
} from '@/apis/services/whatsapp';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { EmptyState, ListSkeleton, QueryState } from '@/components/shared/ui';
import useSession from '@/hooks/useSession';
import PurposeCard from '../../components/PurposeCard';
import StatusNotice from '../../components/StatusNotice';
import styles from './styles';

/** Reminders, follow-ups and feedback requests sent automatically on WhatsApp. */
export default function Automation() {
  const router = useRouter();
  const { can } = useSession();
  const canView = can('whatsapp');
  const { data, isLoading, isError, refetch } = useGetWhatsappAutomationQuery(undefined, {
    skip: !canView,
  });
  const mode = data?.hasWebNumber ? 'FREE_TEXT' : 'TEMPLATE';
  const approved = useGetApprovedTemplatesQuery(undefined, {
    skip: !canView || !data || data.hasWebNumber || !data.hasOfficialNumber,
  });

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

  const hasNumber = !!data && (data.hasWebNumber || data.hasOfficialNumber);

  return (
    <ScreenWrapper variant="main" isScrollable style={styles.screen}>
      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        loading={<ListSkeleton rows={5} />}
        isEmpty={!hasNumber}
        empty={
          <EmptyState
            icon="smartphone"
            title="WA_AUTOMATION_NO_NUMBER_TITLE"
            description="WA_AUTOMATION_NO_NUMBER_DESCRIPTION"
            action={
              can('whatsapp')
                ? {
                    title: 'NAV_WHATSAPP_CONFIGURATION',
                    onPress: () => router.push('/whatsapp/configuration'),
                  }
                : undefined
            }
          />
        }
      >
        {!!data && (
          <View style={styles.content}>
            <StatusNotice
              tone="info"
              icon={mode === 'FREE_TEXT' ? 'messageSquare' : 'shieldCheck'}
              text={mode === 'FREE_TEXT' ? 'WA_MODE_FREE_TEXT_HINT' : 'WA_MODE_TEMPLATE_HINT'}
            />
            {mode === 'TEMPLATE' && approved.isError && (
              <StatusNotice tone="danger" icon="circleAlert" text="WA_TEMPLATES_LOAD_ERROR" />
            )}
            {APPOINTMENT_TEMPLATE_PURPOSES.map((purpose) => (
              <PurposeCard
                key={purpose}
                purpose={purpose}
                template={data.templates.find((item) => item.purpose === purpose) ?? null}
                mode={mode}
                placeholders={data.placeholders}
                approvedTemplates={approved.data ?? []}
                isTemplatesLoading={approved.isLoading}
              />
            ))}
          </View>
        )}
      </QueryState>
    </ScreenWrapper>
  );
}
