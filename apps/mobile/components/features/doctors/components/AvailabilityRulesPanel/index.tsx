import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { DAYS_OF_WEEK, ID } from '@/apis/@types/common';
import { AvailabilityRule } from '@/apis/services/doctors/types';
import {
  useDeleteAvailabilityRuleMutation,
  useGenerateRuleSlotsMutation,
  useGetAvailabilityRulesQuery,
  useUpdateAvailabilityRuleMutation,
} from '@/apis/services/doctors';
import { useGetServiceOptionsQuery } from '@/apis/services/lookups';
import { Button, EmptyState, Icon, ListSkeleton, QueryState, Text } from '@/components/shared/ui';
import { showActions, showConfirm } from '@/components/shared/wrappers';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { SCHEDULE_DAYS_AHEAD } from '../../constants';
import AvailabilityRuleCard from '../AvailabilityRuleCard';
import { AvailabilityRulesPanelProps } from './types';
import styles from './styles';

const byDayThenTime = (a: AvailabilityRule, b: AvailabilityRule) =>
  DAYS_OF_WEEK.indexOf(a.dayOfWeek) - DAYS_OF_WEEK.indexOf(b.dayOfWeek) ||
  a.startTime.localeCompare(b.startTime);

/** Weekly availability rules of a doctor, with add / toggle / generate / edit / delete. */
export default function AvailabilityRulesPanel({
  doctorId,
  canManage,
}: AvailabilityRulesPanelProps) {
  const router = useRouter();
  const rulesQuery = useGetAvailabilityRulesQuery(doctorId);
  const servicesQuery = useGetServiceOptionsQuery({ doctorId });
  const [updateRule] = useUpdateAvailabilityRuleMutation();
  const [deleteRule] = useDeleteAvailabilityRuleMutation();
  const [generateSlots] = useGenerateRuleSlotsMutation();
  const [generatingId, setGeneratingId] = useState<ID | null>(null);

  const rules = useMemo(() => [...(rulesQuery.data ?? [])].sort(byDayThenTime), [rulesQuery.data]);
  const serviceNameById = useMemo(
    () => new Map((servicesQuery.data ?? []).map((service) => [service.id, service.name])),
    [servicesQuery.data]
  );

  const addRule = () =>
    router.push({ pathname: '/doctors/[id]/rules/new', params: { id: doctorId } });

  const toggleActive = async (rule: AvailabilityRule, isActive: boolean) => {
    try {
      await updateRule({ id: rule.id, body: { isActive } }).unwrap();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const generate = async (rule: AvailabilityRule) => {
    setGeneratingId(rule.id);
    try {
      const result = await generateSlots({
        id: rule.id,
        body: { days: SCHEDULE_DAYS_AHEAD },
      }).unwrap();
      showSuccessMsg({ msg: `${t('SCHEDULE_GENERATED_COUNT')}: ${result.created}` });
    } catch {
      // The error toast is shown by the API error middleware.
    } finally {
      setGeneratingId(null);
    }
  };

  const openMore = async (rule: AvailabilityRule) => {
    const key = await showActions({
      actions: [
        { key: 'edit', label: 'EDIT', icon: 'pencil' },
        { key: 'delete', label: 'DELETE', icon: 'trash2', isDestructive: true },
      ],
    });
    if (key === 'edit') {
      router.push({
        pathname: '/doctors/[id]/rules/[ruleId]',
        params: { id: doctorId, ruleId: rule.id },
      });
    }
    if (key === 'delete') {
      const { confirmed } = await showConfirm({
        title: 'SCHEDULE_DELETE_RULE_TITLE',
        description: 'SCHEDULE_DELETE_RULE_DESCRIPTION',
        confirmTitle: 'DELETE',
        isDestructive: true,
      });
      if (!confirmed) return;
      try {
        await deleteRule(rule.id).unwrap();
        showSuccessMsg({ msg: t('DELETED_SUCCESSFULLY') });
      } catch {
        // The error toast is shown by the API error middleware.
      }
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text variant="H4">SCHEDULE_RULES_TITLE</Text>
          <Text variant="xsm" color="caption">
            SCHEDULE_RULES_SUBTITLE
          </Text>
        </View>
        {canManage && rules.length > 0 && (
          <Button
            title="SCHEDULE_ADD_RULE"
            size="sm"
            prefix={<Icon name="plus" size={16} color="onAction" />}
            onPress={() => addRule()}
          />
        )}
      </View>

      <QueryState
        isLoading={rulesQuery.isLoading}
        isError={rulesQuery.isError}
        onRetry={rulesQuery.refetch}
        isEmpty={!rules.length}
        loading={<ListSkeleton rows={3} variant="card" hasAvatar={false} />}
        empty={
          <EmptyState
            icon="clock"
            title="SCHEDULE_NO_RULES"
            description="SCHEDULE_NO_RULES_DESCRIPTION"
            action={canManage ? { title: 'SCHEDULE_ADD_RULE', onPress: addRule } : undefined}
            isCompact
          />
        }
      >
        {rules.map((rule) => (
          <AvailabilityRuleCard
            key={rule.id}
            rule={rule}
            serviceNames={rule.serviceIds
              .map((id) => serviceNameById.get(id))
              .filter((name): name is string => !!name)}
            canManage={canManage}
            isGenerating={generatingId === rule.id}
            onToggleActive={(isActive) => toggleActive(rule, isActive)}
            onGenerate={() => generate(rule)}
            onMorePress={() => openMore(rule)}
          />
        ))}
      </QueryState>
    </View>
  );
}
