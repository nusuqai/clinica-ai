import { View } from 'react-native';
import { t } from 'i18next';
import { Badge, ChipGroup, DropDown, Input, Text } from '@/components/shared/ui';
import { formatNumber } from '@/utils/format';
import { HealthQuestionFieldProps } from './types';
import styles from './styles';

type BooleanChoice = 'YES' | 'NO';

const BOOLEAN_OPTIONS: { value: BooleanChoice; label: string }[] = [
  { value: 'YES', label: 'YES' },
  { value: 'NO', label: 'NO' },
];

/** The right input for a health question: text, number (with bounds), select or yes/no. */
export default function HealthQuestionField({
  question,
  draft,
  onChange,
  error,
  isFollowUp = false,
}: HealthQuestionFieldProps) {
  const bounds =
    question.type === 'NUMBER' && (question.minValue !== null || question.maxValue !== null)
      ? t('MED_NUMBER_RANGE', {
          min: question.minValue !== null ? formatNumber(question.minValue) : '—',
          max: question.maxValue !== null ? formatNumber(question.maxValue) : '—',
        })
      : null;
  const hint = [question.helpText, question.type === 'TEXT' ? question.placeholder : null, bounds]
    .filter(Boolean)
    .join(' · ');
  const textValue = typeof draft.value === 'string' ? draft.value : '';
  const booleanValue: BooleanChoice | '' =
    draft.value === true ? 'YES' : draft.value === false ? 'NO' : '';

  const renderInput = () => {
    switch (question.type) {
      case 'BOOLEAN':
        return (
          <ChipGroup<BooleanChoice | ''>
            isScrollable={false}
            options={BOOLEAN_OPTIONS}
            value={booleanValue}
            onChange={(choice) =>
              onChange({
                ...draft,
                // Tapping the selected answer again clears it.
                value: choice === booleanValue ? null : choice === 'YES',
              })
            }
          />
        );
      case 'SELECT':
        return (
          <DropDown
            data={[
              { label: t('MED_NO_ANSWER'), value: '' },
              ...question.options.map((option) => ({ label: option.label, value: option.id })),
            ]}
            inputValue={draft.optionId ?? ''}
            onChange={(value) => onChange({ ...draft, optionId: value ? String(value) : null })}
          />
        );
      case 'NUMBER':
        return (
          <Input
            placeholder="TYPE_HERE"
            keyboardType="decimal-pad"
            value={textValue}
            error={error}
            onChange={(value) => onChange({ ...draft, value })}
            suffix={
              question.unit ? (
                <Text variant="sm" color="caption" autoTranslate={false}>
                  {question.unit}
                </Text>
              ) : null
            }
          />
        );
      default:
        return (
          <Input
            placeholder="TYPE_HERE"
            value={textValue}
            multiline={question.multiline}
            inputStyle={question.multiline ? styles.multiline : undefined}
            onChange={(value) => onChange({ ...draft, value })}
          />
        );
    }
  };

  return (
    <View style={[styles.container, isFollowUp && styles.followUp]}>
      <View style={styles.labelRow}>
        <Text variant="sm" fontFamily="font600" autoTranslate={false} style={styles.label}>
          {question.required ? `${question.label} *` : question.label}
        </Text>
        {question.audience === 'STAFF' && <Badge tone="info" icon="lock" label="MED_STAFF_ONLY" />}
      </View>
      {!!hint && (
        <Text variant="xsm" color="caption" autoTranslate={false}>
          {hint}
        </Text>
      )}
      {renderInput()}
      {!!error && question.type !== 'NUMBER' && (
        <Text variant="xsm" color="danger">
          {error}
        </Text>
      )}
    </View>
  );
}
