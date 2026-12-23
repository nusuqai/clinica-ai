import { View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { t } from 'i18next';
import { OperationMessageKind } from '@/apis/services/operations/types';
import { useGetOperationQuery } from '@/apis/services/operations';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { Badge, Button, Icon, InfoRow, ListSkeleton, QueryState } from '@/components/shared/ui';
import { SectionCard, showActions } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import { formatDuration } from '@/utils/format';
import OperationChecklist from '../../components/OperationChecklist';
import OperationFiles from '../../components/OperationFiles';
import OperationHistory from '../../components/OperationHistory';
import OperationPayments from '../../components/OperationPayments';
import OperationSummaryCard from '../../components/OperationSummaryCard';
import { MESSAGE_KINDS } from '../../constants';
import useOperationStatusActions from '../../hooks/useOperationStatusActions';
import { getPlaceLabel, getScheduleLabel } from '../../utils';
import styles from './styles';

/** One surgery case. Staff with `operations` manage it; doctors see it read-only. */
export default function OperationDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { can } = useSession();
  const canEdit = can('operations');
  const { data: operation, isLoading, isError, refetch } = useGetOperationQuery(id);
  const { actions, run, isChanging } = useOperationStatusActions(operation);

  const openSend = async () => {
    const kind = await showActions({
      title: 'OPS_SEND_TO_PATIENT',
      autoTranslateTitle: true,
      actions: MESSAGE_KINDS.map(({ key, label, icon }) => ({ key, label, icon })),
    });
    if (!kind) return;
    router.push({
      pathname: '/operations/[id]/send',
      params: { id, kind: kind as OperationMessageKind },
    });
  };

  const scheduleValue = operation
    ? [
        getScheduleLabel(operation.scheduledDate, operation.startTime),
        operation.durationMin ? formatDuration(operation.durationMin) : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  return (
    <ScreenWrapper variant="main" isScrollable style={styles.screen}>
      <Stack.Screen options={{ title: operation?.name ?? t('OPS_DETAIL_TITLE') }} />
      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        loading={<ListSkeleton rows={5} variant="row" hasAvatar={false} />}
      >
        {!!operation && (
          <View style={styles.sections}>
            <OperationSummaryCard
              operation={operation}
              onOpenPatient={() =>
                router.push({ pathname: '/patients/[id]', params: { id: operation.patientId } })
              }
              onOpenConversation={
                operation.conversationId
                  ? () =>
                      router.push({
                        pathname: '/inbox/[id]',
                        params: { id: operation.conversationId as string },
                      })
                  : undefined
              }
            />

            {canEdit && actions.length > 0 && (
              <SectionCard title="OPS_NEXT_STEP">
                <View style={styles.actions}>
                  {actions.map((action) => (
                    <Button
                      key={action.key}
                      title={action.label}
                      size="md"
                      variant={action.variant}
                      isFullWidth
                      disabled={isChanging}
                      prefix={
                        <Icon
                          name={action.icon}
                          size={16}
                          color={action.variant === 'outlined' ? 'action' : 'onAction'}
                        />
                      }
                      onPress={() => void run(action)}
                    />
                  ))}
                </View>
              </SectionCard>
            )}

            {canEdit && (
              <Button
                title="OPS_SEND_TO_PATIENT"
                variant="outlined"
                prefix={<Icon name="send" size={16} color="action" />}
                onPress={() => void openSend()}
              />
            )}

            <SectionCard
              title="OPS_INFO_TITLE"
              action={
                canEdit
                  ? {
                      title: 'OPS_EDIT_DATA',
                      icon: 'pencil',
                      onPress: () =>
                        router.push({ pathname: '/operations/[id]/edit', params: { id } }),
                    }
                  : undefined
              }
            >
              <InfoRow label="OPS_APPOINTMENT" icon="calendarDays" value={scheduleValue} />
              <InfoRow label="OPS_PLACE" icon="mapPin" value={getPlaceLabel(operation)} />
              <InfoRow label="OPS_SURGEON" icon="stethoscope" value={operation.doctorName} />
              <InfoRow label="OPS_ANESTHESIA" icon="activity" value={operation.anesthesia} />
              <InfoRow label="OPS_CONSENT" icon="fileText">
                <Badge
                  label={operation.consentSigned ? 'OPS_CONSENT_SIGNED' : 'OPS_CONSENT_NOT_SIGNED'}
                  tone={operation.consentSigned ? 'success' : 'warning'}
                />
              </InfoRow>
              <InfoRow label="OPS_COORDINATOR" icon="userCheck" value={operation.coordinatorName} />
              {operation.blockSchedule && (
                <InfoRow label="OPS_BLOCK_SCHEDULE" icon="ban" value={t('YES')} />
              )}
              {!!operation.notes && (
                <InfoRow
                  label="OPS_INTERNAL_NOTES"
                  icon="stickyNote"
                  value={operation.notes}
                  isStacked
                />
              )}
            </SectionCard>

            <OperationChecklist operation={operation} canEdit={canEdit} />

            <OperationPayments
              operation={operation}
              onAddPayment={
                canEdit
                  ? () => router.push({ pathname: '/operations/[id]/payment', params: { id } })
                  : undefined
              }
            />

            <SectionCard
              title="OPS_INSTRUCTIONS_TITLE"
              action={
                canEdit
                  ? {
                      title: 'EDIT',
                      icon: 'pencil',
                      onPress: () =>
                        router.push({ pathname: '/operations/[id]/instructions', params: { id } }),
                    }
                  : undefined
              }
            >
              <InfoRow label="OPS_PREOP" value={operation.preOpInstructions} isStacked />
              <InfoRow label="OPS_POSTOP" value={operation.postOpInstructions} isStacked />
            </SectionCard>

            <OperationFiles operation={operation} canEdit={canEdit} />

            <OperationHistory events={operation.events} />
          </View>
        )}
      </QueryState>
    </ScreenWrapper>
  );
}
