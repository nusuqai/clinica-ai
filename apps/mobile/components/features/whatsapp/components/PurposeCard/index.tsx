import { useRef, useState } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { t } from 'i18next';
import { Badge, Button, Icon, Input, SwitchRow, Text } from '@/components/shared/ui';
import GLOBAL_STYLES from '@/constants/GlobalStyles';
import { formatNumber } from '@/utils/format';
import usePurposeTemplateForm from '../../hooks/usePurposeTemplateForm';
import { UNIT_LABELS, UNIT_MINUTES } from '../../meta';
import TemplateMapper from '../TemplateMapper';
import TokenChips from '../TokenChips';
import { PurposeCardProps } from './types';
import styles from './styles';

/** One automated message (reminder, feedback, follow-up): collapsible summary + editor. */
export default function PurposeCard({
  purpose,
  template,
  mode,
  placeholders,
  approvedTemplates,
  isTemplatesLoading,
}: PurposeCardProps) {
  const form = usePurposeTemplateForm({ purpose, template, mode });
  const { meta } = form;
  const [isOpen, setIsOpen] = useState(false);
  const selection = useRef({ start: 0, end: 0 });

  const insertToken = (token: string) => {
    const { start, end } = selection.current;
    const text = form.bodyText;
    const safeStart = Math.min(start, text.length);
    const safeEnd = Math.min(Math.max(end, safeStart), text.length);
    const next = `${text.slice(0, safeStart)}${token}${text.slice(safeEnd)}`;
    form.setBodyText(next);
    selection.current = { start: safeStart + token.length, end: safeStart + token.length };
  };

  const statusBadge = !template
    ? { label: 'WA_NOT_CONFIGURED', tone: 'neutral' as const }
    : template.enabled
      ? { label: 'ENABLED', tone: 'success' as const }
      : { label: 'DISABLED', tone: 'warning' as const };

  const summary = template
    ? `${formatNumber(Math.round(template[meta.field] / UNIT_MINUTES[meta.unit]))} ${t(UNIT_LABELS[meta.unit])}`
    : t(meta.description);

  return (
    <View style={styles.card}>
      <TouchableOpacity
        style={styles.header}
        onPress={() => setIsOpen((value) => !value)}
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        accessibilityLabel={t(meta.title)}
      >
        <View style={styles.iconChip}>
          <Icon name={meta.icon} size={20} color="action" />
        </View>
        <View style={styles.headerText}>
          <Text variant="md" fontFamily="font700">
            {meta.title}
          </Text>
          <Text variant="xsm" color="caption" autoTranslate={false} numberOfLines={2}>
            {summary}
          </Text>
          <Badge label={statusBadge.label} tone={statusBadge.tone} />
        </View>
        <View style={isOpen ? undefined : GLOBAL_STYLES.flipInArabic}>
          <Icon name={isOpen ? 'chevronDown' : 'chevronRight'} size={18} color="caption" />
        </View>
      </TouchableOpacity>

      {isOpen && (
        <View style={styles.body}>
          <View style={styles.divider} />
          <Text variant="sm" color="caption">
            {meta.description}
          </Text>
          <SwitchRow
            label="WA_SEND_AUTOMATICALLY"
            value={form.enabled}
            onValueChange={form.setEnabled}
          />
          <Input
            label={meta.timingLabel}
            value={form.timingText}
            onChange={form.setTimingText}
            keyboardType="number-pad"
            maxLength={4}
            error={form.timingError}
            suffix={
              <Text variant="sm" color="caption">
                {UNIT_LABELS[meta.unit]}
              </Text>
            }
          />

          {mode === 'FREE_TEXT' ? (
            <View style={GLOBAL_STYLES.gap8}>
              <Input
                label="WA_MESSAGE_TEXT"
                placeholder="WA_MESSAGE_PLACEHOLDER"
                value={form.bodyText}
                onChange={form.setBodyText}
                onSelectionChange={(event) => {
                  selection.current = event.nativeEvent.selection;
                }}
                multiline
                inputStyle={styles.message}
                error={form.contentError}
              />
              <TokenChips tokens={placeholders} onInsert={insertToken} />
            </View>
          ) : (
            <View style={GLOBAL_STYLES.gap8}>
              <TemplateMapper
                templates={approvedTemplates}
                isLoading={isTemplatesLoading}
                templateName={form.templateName}
                onTemplateChange={form.chooseTemplate}
                variableMap={form.variableMap}
                onVariableChange={form.setVariable}
                placeholders={placeholders}
              />
              {!!form.contentError && (
                <Text variant="xsm" color="danger">
                  {form.contentError}
                </Text>
              )}
            </View>
          )}

          <View style={styles.actions}>
            {!!template && (
              <View style={styles.action}>
                <Button
                  title="WA_UNLINK_TEMPLATE"
                  variant="ghost"
                  prefix={<Icon name="unlink" size={16} color="danger" />}
                  onPress={() => form.unlink()}
                  isLoading={form.isDeleting}
                />
              </View>
            )}
            <View style={styles.action}>
              <Button title="SAVE" onPress={() => form.submit()} isLoading={form.isSaving} />
            </View>
          </View>
        </View>
      )}
    </View>
  );
}
