import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { t } from 'i18next';
import {
  useGetOperationConflictsQuery,
  useGetOperationQuery,
  useScheduleOperationMutation,
} from '@/apis/services/operations';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Button,
  DateField,
  EmptyState,
  Icon,
  Input,
  ListSkeleton,
  QueryState,
  Text,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import { formatDate, formatTimeRange } from '@/utils/format';
import showSuccessMsg from '@/utils/showSuccessMsg';
import styles from './styles';

const DEFAULT_DURATION = 60;

/** "تحديد الموعد": date, start time and duration; warns about surgeon conflicts. */
export default function OperationSchedule() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { can } = useSession();
  const canManage = can('operations');
  const {
    data: operation,
    isLoading,
    isError,
    refetch,
  } = useGetOperationQuery(id, {
    skip: !canManage,
  });
  const [scheduleOperation, { isLoading: isSaving }] = useScheduleOperationMutation();
  // Edits override the current schedule (prefilled when rescheduling). `undefined` = untouched.
  const [dateDraft, setDate] = useState<string | null>();
  const [timeDraft, setTime] = useState<string | null>();
  const [durationDraft, setDuration] = useState<string>();
  const [isSubmitted, setIsSubmitted] = useState(false);

  const date =
    dateDraft !== undefined ? dateDraft : (operation?.scheduledDate?.slice(0, 10) ?? null);
  const time = timeDraft !== undefined ? timeDraft : (operation?.startTime ?? null);
  const duration = durationDraft ?? String(operation?.durationMin ?? DEFAULT_DURATION);

  const durationMin = Number(duration);
  const isDurationValid = Number.isInteger(durationMin) && durationMin > 0;
  const isComplete = !!date && !!time && isDurationValid;

  const conflicts = useGetOperationConflictsQuery(
    { id, scheduledDate: date ?? '', startTime: time ?? '', durationMin },
    { skip: !isComplete || !operation?.doctorId }
  );

  const submit = async () => {
    setIsSubmitted(true);
    if (!isComplete || !date || !time) return;
    try {
      await scheduleOperation({
        id,
        body: { scheduledDate: date, startTime: time, durationMin },
      }).unwrap();
      showSuccessMsg({ msg: t('OPS_SCHEDULED_SUCCESS') });
      router.back();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  if (!canManage) {
    return (
      <ScreenWrapper variant="main">
        <EmptyState
          icon="lock"
          title="OPS_NO_ACCESS_TITLE"
          description="NO_PERMISSIONS_DESCRIPTION"
        />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper variant="main" isScrollable style={styles.screen}>
      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        loading={<ListSkeleton rows={3} variant="row" hasAvatar={false} />}
      >
        <View style={styles.sections}>
          <SectionCard title="OPS_SCHEDULE_TITLE" subtitle="OPS_SCHEDULE_HINT">
            <View style={styles.fields}>
              <DateField
                mode="date"
                label="DATE"
                value={date}
                onChange={setDate}
                minimumDate={new Date()}
                error={isSubmitted && !date ? 'FIELD_REQUIRED' : undefined}
              />
              <DateField
                mode="time"
                label="OPS_START_TIME"
                value={time}
                onChange={setTime}
                error={isSubmitted && !time ? 'FIELD_REQUIRED' : undefined}
              />
              <Input
                label="DURATION_MINUTES"
                placeholder="OPS_DURATION_PLACEHOLDER"
                keyboardType="number-pad"
                value={duration}
                onChange={setDuration}
                error={isSubmitted && !isDurationValid ? 'OPS_INVALID_DURATION' : undefined}
              />
            </View>
          </SectionCard>

          {!!conflicts.data?.length && (
            <View style={styles.warning}>
              <View style={styles.warningHeader}>
                <Icon name="circleAlert" size={18} color="warning" />
                <Text variant="md" fontFamily="font700" color="warning" style={styles.flex}>
                  OPS_SURGEON_CONFLICT_TITLE
                </Text>
              </View>
              <Text variant="sm" color="body">
                OPS_SURGEON_CONFLICT_DESCRIPTION
              </Text>
              {conflicts.data.map((conflict, index) => (
                <Text
                  key={`${conflict.date}-${conflict.startTime}-${index}`}
                  variant="sm"
                  autoTranslate={false}
                >
                  {`• ${conflict.title} — ${formatDate(conflict.date)} ${formatTimeRange(
                    conflict.startTime,
                    conflict.endTime
                  )}`}
                </Text>
              ))}
            </View>
          )}

          <Button title="OPS_SAVE_SCHEDULE" onPress={() => void submit()} isLoading={isSaving} />
        </View>
      </QueryState>
    </ScreenWrapper>
  );
}
