import { View } from 'react-native';
import { t } from 'i18next';
import { Badge, Button, Icon, Input, Text } from '@/components/shared/ui';
import { formatMoney, formatNumber } from '@/utils/format';
import { CompletionLineCardProps } from './types';
import styles from './styles';

/** One booked service on the complete-visit screen. */
export default function CompletionLineCard({
  line,
  state,
  onChange,
  error,
}: CompletionLineCardProps) {
  const isRemoved = state?.isRemoved ?? false;
  const isDeclined = line.needsDecision && state?.decision === 'DECLINED';
  const showInputs = !isRemoved && !isDeclined;
  const quantity = Number(state?.quantity || 0);
  const pkg = line.package;
  const over =
    pkg && line.input === 'units' && quantity > pkg.available ? quantity - pkg.available : 0;
  const range =
    line.priceMin || line.priceMax
      ? [line.priceMin, line.priceMax]
          .filter(Boolean)
          .map((value) => formatNumber(value))
          .join(' – ')
      : null;
  const price = Number(state?.price || NaN);
  const isOutsideRange =
    !Number.isNaN(price) &&
    ((line.priceMin !== null && price < Number(line.priceMin)) ||
      (line.priceMax !== null && price > Number(line.priceMax)));
  const unitSuffix = line.unitLabel ? (
    <Text variant="sm" color="caption" autoTranslate={false}>
      {line.unitLabel}
    </Text>
  ) : null;

  return (
    <View style={[styles.card, isRemoved && styles.removed, !!error && styles.cardError]}>
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          <Text
            variant="md"
            fontFamily="font600"
            autoTranslate={false}
            color={isRemoved ? 'caption' : 'heading'}
            style={isRemoved ? styles.struck : undefined}
          >
            {line.serviceName}
          </Text>
          <View style={styles.badges}>
            {pkg ? (
              <Badge
                icon="package"
                tone="primary"
                autoTranslate={false}
                label={`${t('APPT_FROM_PACKAGE_NAMED', { name: pkg.name })}${
                  pkg.creditType === 'SESSIONS' ? ` · ${t('APPT_SESSION_DEDUCTED')}` : ''
                }`}
              />
            ) : (
              line.total !== null &&
              line.input !== 'quantity' &&
              line.input !== 'price' && (
                <Badge tone="neutral" autoTranslate={false} label={formatMoney(line.total)} />
              )
            )}
            {!!line.offerLabel && (
              <Badge tone="info" icon="tag" autoTranslate={false} label={line.offerLabel} />
            )}
            {line.isPreCheck && <Badge tone="info" label="APPT_PRE_CHECK" />}
            {line.needsDecision && <Badge tone="warning" label="APPT_NEEDS_DOCTOR_DECISION" />}
          </View>
        </View>
        <Button
          size="sm"
          variant="ghost"
          title={isRemoved ? 'APPT_UNDO' : 'APPT_NOT_DONE'}
          prefix={<Icon name={isRemoved ? 'undo2' : 'circleX'} size={16} color="caption" />}
          onPress={() => onChange({ isRemoved: !isRemoved })}
        />
      </View>

      {!isRemoved && line.needsDecision && (
        <View style={styles.decisions}>
          <Button
            size="sm"
            variant={state?.decision === 'APPROVED' ? 'primary' : 'outlined'}
            title="APPT_DECISION_APPROVED"
            prefix={
              <Icon
                name="check"
                size={16}
                color={state?.decision === 'APPROVED' ? 'onAction' : 'primary'}
              />
            }
            onPress={() => onChange({ decision: 'APPROVED' })}
          />
          <Button
            size="sm"
            variant={state?.decision === 'DECLINED' ? 'destructive' : 'outlined'}
            title="APPT_DECISION_DECLINED"
            prefix={
              <Icon
                name="closeIcon"
                size={16}
                color={state?.decision === 'DECLINED' ? 'onAction' : 'primary'}
              />
            }
            onPress={() => onChange({ decision: 'DECLINED' })}
          />
          {isDeclined && (
            <Input
              label="APPT_DECLINE_REASON"
              placeholder="TYPE_HERE"
              isOptional
              value={state?.note ?? ''}
              onChange={(note) => onChange({ note })}
            />
          )}
        </View>
      )}

      {showInputs && (line.input === 'quantity' || line.input === 'units') && (
        <View>
          <Input
            label="APPT_USED_QUANTITY"
            placeholder="QUANTITY"
            keyboardType="decimal-pad"
            value={state?.quantity ?? ''}
            onChange={(value) => onChange({ quantity: value })}
            suffix={unitSuffix}
          />
          {pkg && line.input === 'units' && (
            <Text variant="xsm" color={over > 0 ? 'warning' : 'caption'} autoTranslate={false}>
              {`${t('APPT_BALANCE')}: ${pkg.available} → ${Math.max(0, pkg.available - quantity)}${
                over > 0 ? ` · ${t('APPT_UNCOVERED', { n: over })}` : ''
              }`}
            </Text>
          )}
          {!pkg && line.unitPrice !== null && line.pricingType === 'PER_UNIT' && (
            <Text variant="xsm" color="caption" autoTranslate={false}>
              {`${t('TOTAL')}: ${formatMoney(Math.round(Number(line.unitPrice) * quantity * 100) / 100)}`}
            </Text>
          )}
        </View>
      )}

      {showInputs && line.input === 'price' && (
        <View>
          <Input
            label="APPT_FINAL_PRICE_REQUIRED"
            placeholder="PRICE"
            keyboardType="decimal-pad"
            value={state?.price ?? ''}
            onChange={(value) => onChange({ price: value })}
          />
          {!!range && (
            <Text variant="xsm" color="caption" autoTranslate={false}>
              {t('APPT_PRICE_RANGE_HINT', { range })}
            </Text>
          )}
          {isOutsideRange && (
            <Text variant="xsm" color="warning">
              APPT_PRICE_OUTSIDE_RANGE
            </Text>
          )}
        </View>
      )}

      {!!error && (
        <Text variant="xsm" color="danger">
          {error}
        </Text>
      )}
    </View>
  );
}
