import { useState } from 'react';
import { Linking, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useIsFocused } from 'expo-router';
import { t } from 'i18next';
import {
  useCreateMyWhatsappLinkCodeMutation,
  useGetMyWhatsappQuery,
  useUnlinkMyWhatsappMutation,
} from '@/apis/services/whatsapp';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import { Badge, Button, Icon, ListSkeleton, QueryState, Text } from '@/components/shared/ui';
import { SectionCard, showConfirm } from '@/components/shared/wrappers';
import GLOBAL_STYLES from '@/constants/GlobalStyles';
import { formatDate } from '@/utils/format';
import HandleErrors from '@/utils/handleErrors';
import showSuccessMsg from '@/utils/showSuccessMsg';
import StatusNotice from '../../components/StatusNotice';
import useCountdown, { formatCountdown } from '../../hooks/useCountdown';
import { digitsOnly, POLL_INTERVAL_MS } from '../../meta';
import styles from './styles';

const BENEFITS = ['WA_MY_BENEFIT_1', 'WA_MY_BENEFIT_2', 'WA_MY_BENEFIT_3'];

/** Link the member's own WhatsApp to receive staff assistant alerts. Everyone can open it. */
export default function MyWhatsapp() {
  const isFocused = useIsFocused();
  const [isWaitingForCode, setIsWaitingForCode] = useState(false);
  const { data, isLoading, isError, refetch } = useGetMyWhatsappQuery(undefined, {
    pollingInterval: isFocused && isWaitingForCode ? POLL_INTERVAL_MS : 0,
  });
  const [createCode, { isLoading: isCreating }] = useCreateMyWhatsappLinkCodeMutation();
  const [unlink, { isLoading: isUnlinking }] = useUnlinkMyWhatsappMutation();
  const secondsLeft = useCountdown(data?.linkCode ? data.linkCodeExpiresAt : null);

  const isLinked = !!data?.phone && !!data.verifiedAt;
  const hasActiveCode = !!data?.linkCode && secondsLeft > 0;
  const isCodeExpired = !!data?.linkCode && secondsLeft <= 0;

  // Poll while a code is waiting to arrive; stops once it is used or expired.
  if (hasActiveCode !== isWaitingForCode) setIsWaitingForCode(hasActiveCode);

  const generateCode = async () => {
    try {
      await createCode().unwrap();
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const linkAnother = async () => {
    const { confirmed } = await showConfirm({
      title: 'WA_MY_LINK_ANOTHER_TITLE',
      description: 'WA_MY_LINK_ANOTHER_DESCRIPTION',
      confirmTitle: 'WA_MY_CREATE_CODE',
    });
    if (confirmed) await generateCode();
  };

  const unlinkNumber = async () => {
    const { confirmed } = await showConfirm({
      title: 'WA_MY_UNLINK_TITLE',
      description: 'WA_MY_UNLINK_DESCRIPTION',
      confirmTitle: 'WA_MY_UNLINK',
      isDestructive: true,
    });
    if (!confirmed) return;
    try {
      await unlink().unwrap();
      showSuccessMsg({ msg: t('WA_MY_UNLINKED') });
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const copyCode = async () => {
    if (!data?.linkCode) return;
    await Clipboard.setStringAsync(data.linkCode);
    showSuccessMsg({ msg: t('COPIED') });
  };

  const sendCode = async () => {
    if (!data?.linkCode || !data.clinicNumber) return;
    const url = `https://wa.me/${digitsOnly(data.clinicNumber)}?text=${encodeURIComponent(data.linkCode)}`;
    try {
      await Linking.openURL(url);
    } catch {
      HandleErrors(t('WA_MY_OPEN_WHATSAPP_FAILED'));
    }
  };

  return (
    <ScreenWrapper variant="main" isScrollable style={styles.screen}>
      <SectionCard title="WA_MY_WHY_TITLE">
        <View style={styles.benefits}>
          {BENEFITS.map((benefit) => (
            <View key={benefit} style={styles.benefit}>
              <Icon name="bellRing" size={16} color="action" />
              <Text variant="sm" color="body" style={styles.flex}>
                {benefit}
              </Text>
            </View>
          ))}
        </View>
      </SectionCard>

      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        loading={<ListSkeleton rows={2} variant="row" />}
      >
        {!!data && (
          <View style={styles.content}>
            <SectionCard title="WA_MY_STATUS_TITLE">
              <View style={styles.statusRow}>
                <View style={[styles.statusIcon, isLinked && styles.statusIconLinked]}>
                  <Icon
                    name={isLinked ? 'smartphone' : 'unlink'}
                    size={22}
                    color={isLinked ? 'success' : 'caption'}
                  />
                </View>
                <View style={styles.flex}>
                  <Badge
                    label={isLinked ? 'WA_MY_LINKED' : 'WA_MY_NOT_LINKED'}
                    tone={isLinked ? 'success' : 'neutral'}
                    size="md"
                  />
                  {isLinked && (
                    <Text
                      variant="lg"
                      fontFamily="font700"
                      autoTranslate={false}
                      style={styles.ltr}
                    >
                      {data.phone}
                    </Text>
                  )}
                  {isLinked && !!data.verifiedAt && (
                    <Text variant="xsm" color="caption" autoTranslate={false}>
                      {`${t('WA_MY_LINKED_SINCE')}: ${formatDate(data.verifiedAt)}`}
                    </Text>
                  )}
                </View>
              </View>

              {!hasActiveCode && (
                <View style={styles.actions}>
                  {isLinked ? (
                    <>
                      <Button
                        title="WA_MY_LINK_ANOTHER"
                        variant="outlined"
                        prefix={<Icon name="refreshCw" size={16} color="action" />}
                        onPress={() => linkAnother()}
                        isLoading={isCreating}
                      />
                      <Button
                        title="WA_MY_UNLINK"
                        variant="ghost"
                        prefix={<Icon name="unlink" size={16} color="danger" />}
                        onPress={() => unlinkNumber()}
                        isLoading={isUnlinking}
                      />
                    </>
                  ) : (
                    <Button
                      title={isCodeExpired ? 'WA_MY_NEW_CODE' : 'WA_MY_CREATE_CODE'}
                      prefix={<Icon name="keyRound" size={16} color="onAction" />}
                      onPress={() => generateCode()}
                      isLoading={isCreating}
                    />
                  )}
                </View>
              )}

              {isCodeExpired && (
                <StatusNotice tone="danger" icon="timer" text="WA_MY_CODE_EXPIRED" />
              )}
            </SectionCard>

            {hasActiveCode && !!data.linkCode && (
              <SectionCard title="WA_MY_CODE_TITLE" subtitle="WA_MY_CODE_SUBTITLE">
                <View style={styles.codeCard}>
                  <Text
                    variant="H1"
                    autoTranslate={false}
                    style={styles.code}
                    selectable
                    accessibilityLabel={data.linkCode.split('').join(' ')}
                  >
                    {data.linkCode}
                  </Text>
                  <View style={styles.expiry}>
                    <Icon name="timer" size={14} color="caption" />
                    <Text
                      variant="xsm"
                      color="caption"
                      autoTranslate={false}
                      accessibilityLiveRegion="polite"
                    >
                      {`${t('WA_MY_CODE_EXPIRES_IN')} ${formatCountdown(secondsLeft)}`}
                    </Text>
                  </View>
                </View>
                <View style={styles.actions}>
                  {!!data.clinicNumber && (
                    <Button
                      title={`${t('WA_MY_SEND_TO')} ${data.clinicNumber}`}
                      prefix={
                        <View style={GLOBAL_STYLES.flipInArabic}>
                          <Icon name="send" size={16} color="onAction" />
                        </View>
                      }
                      onPress={() => sendCode()}
                    />
                  )}
                  <Button
                    title="COPY"
                    variant="outlined"
                    prefix={<Icon name="copy" size={16} color="action" />}
                    onPress={() => copyCode()}
                  />
                </View>
                <StatusNotice tone="warning" icon="hourglass" text="WA_MY_WAITING_FOR_CODE" />
              </SectionCard>
            )}
          </View>
        )}
      </QueryState>
    </ScreenWrapper>
  );
}
