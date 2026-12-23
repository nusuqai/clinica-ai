import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { t } from 'i18next';
import { DEBOUNCE_SECONDS_MAX, DEBOUNCE_SECONDS_MIN } from '@/apis/services/ai/types';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Button,
  EmptyState,
  Icon,
  IconButton,
  Input,
  ListSkeleton,
  QueryState,
  SwitchRow,
  Text,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import { formatNumber } from '@/utils/format';
import useAiSettingsForm from '../../hooks/useAiSettingsForm';
import styles from './styles';

/** AI assistant settings: on/off switches, reply delay, unit balance. */
export default function AiSettings() {
  const router = useRouter();
  const { can } = useSession();
  const canView = can('agent');
  const form = useAiSettingsForm({ skip: !canView });
  const { query, toggles } = form;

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

  const settings = query.data;
  const isOut = !!settings && settings.unitBalance <= 0;
  const isLow = !!settings && !isOut && settings.unitBalance <= settings.lowUnitsThreshold;

  return (
    <ScreenWrapper variant="main" isScrollable style={styles.screen}>
      <QueryState
        isLoading={query.isLoading || (!!settings && !toggles)}
        isError={query.isError}
        onRetry={query.refetch}
        loading={<ListSkeleton rows={5} variant="row" hasAvatar={false} />}
      >
        {!!settings && !!toggles && (
          <View style={styles.content}>
            <SectionCard
              title="AI_UNITS"
              action={{
                title: 'USAGE_REPORT',
                icon: 'chartColumn',
                onPress: () => router.push('/ai/usage'),
              }}
            >
              <View style={styles.balance}>
                <View
                  style={[
                    styles.balanceIcon,
                    isOut && styles.iconDanger,
                    isLow && styles.iconWarning,
                  ]}
                >
                  <Icon
                    name="bot"
                    size={22}
                    color={isOut ? 'danger' : isLow ? 'warning' : 'action'}
                  />
                </View>
                <View style={styles.balanceText}>
                  <Text
                    variant="H1"
                    autoTranslate={false}
                    color={isOut ? 'danger' : isLow ? 'warning' : 'heading'}
                  >
                    {`${formatNumber(settings.unitBalance)} ${t('UNIT')}`}
                  </Text>
                  <Text variant="xsm" color="caption" autoTranslate={false}>
                    {`${t('AI_LOW_THRESHOLD')}: ${formatNumber(settings.lowUnitsThreshold)}`}
                  </Text>
                </View>
              </View>
              {(isOut || isLow) && (
                <View style={[styles.notice, isOut ? styles.noticeDanger : styles.noticeWarning]}>
                  <Icon name="circleAlert" size={16} color={isOut ? 'danger' : 'warning'} />
                  <Text variant="sm" color={isOut ? 'danger' : 'warning'} style={styles.noticeText}>
                    {isOut ? 'AI_UNITS_OUT_HINT' : 'AI_UNITS_LOW_HINT'}
                  </Text>
                </View>
              )}
            </SectionCard>

            <SectionCard title="AI_ASSISTANT_SECTION">
              <View style={styles.switches}>
                <SwitchRow
                  label="AI_ENABLED"
                  description="AI_ENABLED_HINT"
                  value={toggles.aiEnabled}
                  onValueChange={(value) => form.setToggle('aiEnabled', value)}
                  disabled={form.isSaving}
                />
                <View style={styles.divider} />
                <SwitchRow
                  label="AI_VOICE_REPLY"
                  description="AI_VOICE_REPLY_HINT"
                  value={toggles.voiceReplyEnabled}
                  onValueChange={(value) => form.setToggle('voiceReplyEnabled', value)}
                  disabled={form.isSaving || !toggles.aiEnabled}
                />
                <View style={styles.divider} />
                <SwitchRow
                  label="AI_IMAGE_ANALYSIS"
                  description="AI_IMAGE_ANALYSIS_HINT"
                  value={toggles.imageAnalysisEnabled}
                  onValueChange={(value) => form.setToggle('imageAnalysisEnabled', value)}
                  disabled={form.isSaving || !toggles.aiEnabled}
                />
                <View style={styles.divider} />
                <SwitchRow
                  label="AI_IMAGE_AUTO_REPLY"
                  description="AI_IMAGE_AUTO_REPLY_HINT"
                  value={toggles.imageAutoReplyEnabled}
                  onValueChange={(value) => form.setToggle('imageAutoReplyEnabled', value)}
                  disabled={form.isSaving || !toggles.aiEnabled || !toggles.imageAnalysisEnabled}
                />
              </View>
            </SectionCard>

            <SectionCard title="AI_DEBOUNCE" subtitle="AI_DEBOUNCE_HINT">
              <View style={styles.stepper}>
                <IconButton
                  icon="minus"
                  accessibilityLabel="AI_DEBOUNCE_DECREASE"
                  onPress={() => form.stepDebounce(-5)}
                  disabled={Number(form.debounceText) <= DEBOUNCE_SECONDS_MIN}
                />
                <View style={styles.stepperInput}>
                  <Input
                    value={form.debounceText}
                    onChange={(text) => form.setDebounceText(text.replace(/[^\d]/g, ''))}
                    keyboardType="number-pad"
                    maxLength={3}
                    textAlign="center"
                    accessibilityLabel={t('AI_DEBOUNCE')}
                    suffix={
                      <Text variant="sm" color="caption">
                        AI_SECONDS
                      </Text>
                    }
                  />
                </View>
                <IconButton
                  icon="plus"
                  accessibilityLabel="AI_DEBOUNCE_INCREASE"
                  onPress={() => form.stepDebounce(5)}
                  disabled={Number(form.debounceText) >= DEBOUNCE_SECONDS_MAX}
                />
              </View>
              {!form.isDebounceValid && (
                <Text variant="xsm" color="danger">
                  AI_DEBOUNCE_RANGE_ERROR
                </Text>
              )}
              <Button
                title="SAVE"
                size="md"
                onPress={() => form.saveDebounce()}
                isLoading={form.isSaving}
                disabled={!form.isDebounceValid || !form.isDebounceDirty}
              />
            </SectionCard>
          </View>
        )}
      </QueryState>
    </ScreenWrapper>
  );
}
