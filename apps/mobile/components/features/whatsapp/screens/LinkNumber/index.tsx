import { useState } from 'react';
import { View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { t } from 'i18next';
import {
  useGetWhatsappConnectionQuery,
  useRequestPairingCodeMutation,
} from '@/apis/services/whatsapp';
import ScreenWrapper from '@/components/shared/layout/ScreenWrapper';
import {
  Badge,
  Button,
  EmptyState,
  Icon,
  Image,
  Input,
  QueryState,
  SegmentedControl,
  Skeleton,
  Text,
} from '@/components/shared/ui';
import { SectionCard } from '@/components/shared/wrappers';
import useSession from '@/hooks/useSession';
import showSuccessMsg from '@/utils/showSuccessMsg';
import StatusNotice from '../../components/StatusNotice';
import { CONNECTION_STATUS_META, digitsOnly, POLL_INTERVAL_MS } from '../../meta';
import styles from './styles';

type LinkMethod = 'QR' | 'CODE';

const METHOD_OPTIONS: { value: LinkMethod; label: string }[] = [
  { value: 'QR', label: 'WA_LINK_BY_QR' },
  { value: 'CODE', label: 'WA_LINK_BY_CODE' },
];

const QR_STEPS = ['WA_QR_STEP_1', 'WA_QR_STEP_2', 'WA_QR_STEP_3'];
const CODE_STEPS = ['WA_QR_STEP_1', 'WA_QR_STEP_2', 'WA_CODE_STEP_3'];

const formatPairingCode = (code: string) =>
  code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code;

function Steps({ steps }: { steps: string[] }) {
  return (
    <View style={styles.steps}>
      {steps.map((step, index) => (
        <View key={step} style={styles.step}>
          <View style={styles.stepIndex}>
            <Text variant="xsm" fontFamily="font700" color="primary" autoTranslate={false}>
              {String(index + 1)}
            </Text>
          </View>
          <Text variant="sm" color="body" style={styles.stepText}>
            {step}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Link a WhatsApp Web number by QR code or pairing code; polls until connected. */
export default function LinkNumber() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { can } = useSession();
  const canView = can('whatsapp');
  const [method, setMethod] = useState<LinkMethod>('QR');
  const [phone, setPhone] = useState('');
  const [pairingCode, setPairingCode] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  const { data, isLoading, isError, refetch } = useGetWhatsappConnectionQuery(id, {
    skip: !canView || !id,
    pollingInterval: isFocused && !isConnected ? POLL_INTERVAL_MS : 0,
    skipPollingIfUnfocused: true,
  });
  const [requestCode, { isLoading: isRequesting }] = useRequestPairingCodeMutation();

  if (data?.status === 'CONNECTED' && !isConnected) setIsConnected(true);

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

  const getCode = async () => {
    try {
      const digits = digitsOnly(phone);
      const result = await requestCode({ id, body: digits ? { phone: digits } : {} }).unwrap();
      setPairingCode(result.code);
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  const copyCode = async () => {
    if (!pairingCode) return;
    await Clipboard.setStringAsync(pairingCode);
    showSuccessMsg({ msg: t('COPIED') });
  };

  const status = data ? CONNECTION_STATUS_META[data.status] : null;

  return (
    <ScreenWrapper variant="main" isScrollable style={styles.screen}>
      <QueryState
        isLoading={isLoading}
        isError={isError}
        onRetry={refetch}
        loading={<Skeleton height={320} radius={20} />}
      >
        {isConnected ? (
          <SectionCard>
            <View style={styles.success}>
              <View style={styles.successIcon}>
                <Icon name="circleCheck" size={36} color="success" />
              </View>
              <Text variant="H4" isCentered>
                WA_LINK_SUCCESS_TITLE
              </Text>
              {!!data?.phone && (
                <Text variant="lg" autoTranslate={false} style={styles.phone}>
                  {data.phone}
                </Text>
              )}
              <Text variant="sm" color="caption" isCentered>
                WA_LINK_SUCCESS_HINT
              </Text>
              <Button title="DONE" isFullWidth onPress={() => router.back()} />
            </View>
          </SectionCard>
        ) : (
          <View style={styles.content}>
            <View style={styles.statusRow}>
              <Text variant="sm" color="caption">
                STATUS
              </Text>
              {!!status && <Badge label={status.label} tone={status.tone} icon={status.icon} />}
            </View>

            <SegmentedControl options={METHOD_OPTIONS} value={method} onChange={setMethod} />

            {method === 'QR' ? (
              <SectionCard title="WA_SCAN_QR_TITLE">
                <View style={styles.qrFrame}>
                  {data?.qrCode ? (
                    <Image
                      source={{ uri: data.qrCode }}
                      style={styles.qr}
                      resizeMode="contain"
                      accessibilityLabel={t('WA_QR_ACCESSIBILITY')}
                    />
                  ) : (
                    <View style={styles.qrPlaceholder}>
                      <Skeleton height={styles.qr.height} width={styles.qr.width} />
                      <Text variant="xsm" color="caption" isCentered>
                        WA_QR_GENERATING
                      </Text>
                    </View>
                  )}
                </View>
                <Steps steps={QR_STEPS} />
              </SectionCard>
            ) : (
              <SectionCard title="WA_PAIRING_CODE_TITLE">
                <View style={styles.codeBlock}>
                  <Input
                    label="WA_PAIRING_PHONE"
                    placeholder="WA_PAIRING_PHONE_PLACEHOLDER"
                    value={phone}
                    onChange={setPhone}
                    keyboardType="phone-pad"
                    isOptional
                    inputStyle={styles.phoneInput}
                    prefix={<Icon name="phone" size={18} color="caption" />}
                  />
                  <Button
                    title={pairingCode ? 'WA_NEW_PAIRING_CODE' : 'WA_GET_PAIRING_CODE'}
                    variant={pairingCode ? 'outlined' : 'primary'}
                    onPress={() => getCode()}
                    isLoading={isRequesting}
                  />
                  {!!pairingCode && (
                    <View style={styles.codeCard}>
                      <Text
                        variant="H1"
                        autoTranslate={false}
                        style={styles.code}
                        accessibilityLabel={pairingCode.split('').join(' ')}
                        selectable
                      >
                        {formatPairingCode(pairingCode)}
                      </Text>
                      <Button
                        title="COPY"
                        size="sm"
                        variant="ghost"
                        prefix={<Icon name="copy" size={16} color="action" />}
                        onPress={() => copyCode()}
                      />
                    </View>
                  )}
                </View>
                <Steps steps={CODE_STEPS} />
              </SectionCard>
            )}

            <StatusNotice tone="warning" icon="hourglass" text="WA_WAITING_FOR_LINK" />
          </View>
        )}
      </QueryState>
    </ScreenWrapper>
  );
}
