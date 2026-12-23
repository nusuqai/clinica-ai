import { useMemo } from 'react';
import { View } from 'react-native';
import { t } from 'i18next';
import { DropDown, Text } from '@/components/shared/ui';
import { TemplateMapperProps } from './types';
import styles from './styles';

/** Official number: pick an approved template, map each `{{n}}` to a placeholder, preview it. */
export default function TemplateMapper({
  templates,
  isLoading,
  templateName,
  onTemplateChange,
  variableMap,
  onVariableChange,
  placeholders,
}: TemplateMapperProps) {
  const selected = templates.find((template) => template.name === templateName) ?? null;
  const templateOptions = useMemo(
    () =>
      templates.map((template) => ({
        label: `${template.name} (${template.languageCode})`,
        value: template.name,
      })),
    [templates]
  );
  const tokenOptions = useMemo(
    () => placeholders.map((token) => ({ label: token.label, value: token.token })),
    [placeholders]
  );

  const previewBody = useMemo(() => {
    if (!selected) return '';
    return selected.bodyText.replace(/\{\{(\d+)\}\}/g, (match, index: string) => {
      const token = variableMap[Number(index) - 1];
      const label = placeholders.find((item) => item.token === token)?.label;
      return label ? `[${label}]` : match;
    });
  }, [placeholders, selected, variableMap]);

  return (
    <View style={styles.container}>
      <DropDown
        InputLabel="WA_TEMPLATE"
        InputPlaceholder={t('WA_TEMPLATE_PLACEHOLDER')}
        data={templateOptions}
        inputValue={templateName}
        isLoading={isLoading}
        emptyPlaceholder={t('WA_NO_APPROVED_TEMPLATES')}
        onChange={(value) =>
          onTemplateChange(templates.find((template) => template.name === value) ?? null)
        }
      />

      {!!selected && (
        <View style={styles.preview} accessibilityLabel={t('WA_TEMPLATE_PREVIEW')}>
          {!!selected.headerText && (
            <Text variant="sm" fontFamily="font700" autoTranslate={false}>
              {selected.headerText}
            </Text>
          )}
          <Text variant="sm" color="body" autoTranslate={false}>
            {previewBody}
          </Text>
          {!!selected.footerText && (
            <Text variant="xsm" color="caption" autoTranslate={false}>
              {selected.footerText}
            </Text>
          )}
        </View>
      )}

      {!!selected && selected.variableCount > 0 && (
        <View style={styles.variables}>
          <Text variant="sm" color="body">
            WA_TEMPLATE_VARIABLES
          </Text>
          {Array.from({ length: selected.variableCount }, (_, index) => (
            <View key={index} style={styles.variableRow}>
              <View style={styles.variableIndex}>
                <Text variant="sm" fontFamily="font700" autoTranslate={false}>
                  {`{{${index + 1}}}`}
                </Text>
              </View>
              <View style={styles.variablePicker}>
                <DropDown
                  InputPlaceholder={t('WA_PICK_TOKEN')}
                  data={tokenOptions}
                  inputValue={variableMap[index] ?? ''}
                  onChange={(value) => onVariableChange(index, value ? String(value) : '')}
                />
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
