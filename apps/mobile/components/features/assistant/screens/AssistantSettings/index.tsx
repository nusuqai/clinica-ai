import { Fragment } from 'react';
import { View } from 'react-native';
import { Controller, useWatch } from 'react-hook-form';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { useGetStaffAssistantQuery } from '@/apis/services/assistant';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Button,
  EmptyState,
  ErrorState,
  FormDropDown,
  FormInput,
  FormSwitch,
  Icon,
  ListRow,
  ListSkeleton,
  Text,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import AlertVariablesField from '../../components/AlertVariablesField';
import BatchMinutesStepper from '../../components/BatchMinutesStepper';
import MemberAssistantRow from '../../components/MemberAssistantRow';
import { PERSONAL_EVENTS, ROUTABLE_EVENTS, TEMPLATE_LANGUAGES } from '../../constants';
import useAssistantSettingsForm from '../../hooks/useAssistantSettingsForm';
import useMemberAssistantActions from '../../hooks/useMemberAssistantActions';
import styles from './styles';

const LANGUAGE_OPTIONS = () =>
  TEMPLATE_LANGUAGES.map((item) => ({ value: item.value, label: t(item.label) }));

/** `/assistant` (admin only): WhatsApp alerts to the team about clinic events. */
export default function AssistantSettings() {
  const router = useRouter();
  const { isAdmin } = useSession();
  const { data, isLoading, isError, refetch } = useGetStaffAssistantQuery(undefined, {
    skip: !isAdmin,
  });
  const { control, submit, isSubmitting } = useAssistantSettingsForm(data?.settings);
  const memberActions = useMemberAssistantActions();
  const templateName = useWatch({ control, name: 'alertTemplateName' });
  const enabled = useWatch({ control, name: 'enabled' });

  if (!isAdmin) {
    return (
      <ScreenWrapper variant="main" justifyContent="center">
        <EmptyState
          icon="lock"
          title="ASSISTANT_ADMIN_ONLY_TITLE"
          description="ASSISTANT_ADMIN_ONLY_DESCRIPTION"
        />
      </ScreenWrapper>
    );
  }

  if (isError) {
    return (
      <ScreenWrapper variant="main" justifyContent="center">
        <ErrorState onRetry={refetch} />
      </ScreenWrapper>
    );
  }

  if (isLoading || !data) {
    return (
      <ScreenWrapper variant="main" isScrollable>
        <ListSkeleton rows={3} variant="row" hasAvatar={false} />
        <ListSkeleton rows={4} variant="row" />
      </ScreenWrapper>
    );
  }

  const recipientsCount = (event: string) =>
    data.eventRecipients.find((item) => item.event === event)?.memberIds.length ?? 0;

  return (
    <ScreenWrapper variant="main" isScrollable>
      <SectionCard title="ASSISTANT_SETTINGS" subtitle="ASSISTANT_SETTINGS_SUBTITLE">
        <View style={styles.fields}>
          <FormSwitch
            control={control}
            name="enabled"
            label="ASSISTANT_ENABLED"
            description="ASSISTANT_ENABLED_HINT"
          />
          <View style={styles.divider} />
          <Controller
            control={control}
            name="batchMinutes"
            render={({ field: { value, onChange } }) => (
              <BatchMinutesStepper value={value} onChange={onChange} disabled={!enabled} />
            )}
          />
        </View>
      </SectionCard>

      <SectionCard title="ASSISTANT_ALERT_TEMPLATE" subtitle="ASSISTANT_ALERT_TEMPLATE_SUBTITLE">
        <View style={styles.fields}>
          <FormInput
            control={control}
            name="alertTemplateName"
            label="ASSISTANT_TEMPLATE_NAME"
            placeholder="ASSISTANT_TEMPLATE_NAME_PLACEHOLDER"
            autoCapitalize="none"
            isOptional
            inputStyle={styles.ltr}
          />
          {!!templateName?.trim() && (
            <>
              <FormDropDown
                control={control}
                name="alertTemplateLanguage"
                InputLabel="ASSISTANT_TEMPLATE_LANGUAGE"
                data={LANGUAGE_OPTIONS()}
                requiredMessage="FIELD_REQUIRED"
              />
              <Text variant="md" fontFamily="font500">
                ASSISTANT_VARIABLE_MAP
              </Text>
              <Controller
                control={control}
                name="alertVariableMap"
                render={({ field: { value, onChange } }) => (
                  <AlertVariablesField value={value} onChange={onChange} />
                )}
              />
            </>
          )}
        </View>
      </SectionCard>

      <Button title="SAVE_CHANGES" onPress={() => submit()} isLoading={isSubmitting} />

      <SectionCard title="ASSISTANT_MEMBERS" subtitle="ASSISTANT_MEMBERS_SUBTITLE">
        {data.members.length ? (
          data.members.map((member, index) => (
            <Fragment key={member.memberId}>
              {index > 0 && <View style={styles.divider} />}
              <MemberAssistantRow
                member={member}
                disabled={memberActions.isBusy}
                onToggle={(value) => void memberActions.toggle(member, value)}
                onUnlink={() => void memberActions.unlink(member)}
              />
            </Fragment>
          ))
        ) : (
          <EmptyState isCompact icon="users" title="ASSISTANT_NO_MEMBERS" />
        )}
      </SectionCard>

      <SectionCard title="ASSISTANT_EVENT_ROUTING" subtitle="ASSISTANT_EVENT_ROUTING_SUBTITLE">
        {ROUTABLE_EVENTS.map((item, index) => {
          const count = recipientsCount(item.event);
          return (
            <Fragment key={item.event}>
              {index > 0 && <View style={styles.divider} />}
              <ListRow
                leading={
                  <View style={styles.eventIcon}>
                    <Icon name={item.icon} size={18} color="action" />
                  </View>
                }
                title={t(item.label)}
                meta={
                  count
                    ? `${count} ${t('ASSISTANT_RECIPIENTS_COUNT_SUFFIX')}`
                    : t('ASSISTANT_NO_RECIPIENTS')
                }
                onPress={() =>
                  router.push({
                    pathname: '/assistant/events/[event]',
                    params: { event: item.event },
                  })
                }
              />
            </Fragment>
          );
        })}
      </SectionCard>

      <SectionCard title="ASSISTANT_PERSONAL_EVENTS" subtitle="ASSISTANT_PERSONAL_EVENTS_SUBTITLE">
        {PERSONAL_EVENTS.map((item, index) => (
          <Fragment key={item.event}>
            {index > 0 && <View style={styles.divider} />}
            <View style={styles.personalRow}>
              <View style={[styles.eventIcon, styles.personalIcon]}>
                <Icon name={item.icon} size={18} color="secondary" />
              </View>
              <View style={styles.personalText}>
                <Text variant="md" fontFamily="font500">
                  {item.label}
                </Text>
                <Text variant="sm" color="caption">
                  {item.description}
                </Text>
              </View>
            </View>
          </Fragment>
        ))}
      </SectionCard>
    </ScreenWrapper>
  );
}
