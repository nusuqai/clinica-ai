import { useState } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { t } from 'i18next';
import { LabelColor } from '@/apis/services/inbox/types';
import { useCreateLabelMutation } from '@/apis/services/inbox';
import { Button, Input, Text } from '@/components/shared/ui';
import showSuccessMsg from '@/utils/showSuccessMsg';
import { LABEL_COLOR_KEYS } from '../../constants';
import { LabelDot } from '../LabelChips';
import { LabelFormProps } from './types';
import styles from './styles';

/** Create a personal label: a name and one of the palette colours. */
export default function LabelForm({ onCreated }: LabelFormProps) {
  const [name, setName] = useState('');
  const [color, setColor] = useState<LabelColor>('blue');
  const [hasError, setHasError] = useState(false);
  const [createLabel, { isLoading }] = useCreateLabelMutation();

  const submit = async () => {
    if (!name.trim()) {
      setHasError(true);
      return;
    }
    try {
      const label = await createLabel({ name: name.trim(), color }).unwrap();
      showSuccessMsg({ msg: t('INBOX_LABEL_CREATED') });
      setName('');
      onCreated?.(label);
    } catch {
      // The error toast is shown by the API error middleware.
    }
  };

  return (
    <View style={styles.form}>
      <Input
        label="INBOX_LABEL_NAME"
        placeholder="INBOX_LABEL_NAME_PLACEHOLDER"
        value={name}
        maxLength={40}
        onChange={(text) => {
          setName(text);
          if (hasError) setHasError(false);
        }}
        error={hasError ? 'FIELD_REQUIRED' : undefined}
      />
      <Text variant="sm" color="body">
        INBOX_LABEL_COLOR
      </Text>
      <View style={styles.swatches} accessibilityRole="radiogroup">
        {LABEL_COLOR_KEYS.map((key) => (
          <TouchableOpacity
            key={key}
            style={[styles.swatch, key === color && styles.swatchActive]}
            onPress={() => setColor(key)}
            accessibilityRole="radio"
            accessibilityState={{ selected: key === color }}
            accessibilityLabel={t(`INBOX_COLOR_${key.toUpperCase()}`)}
          >
            <LabelDot color={key} size={20} />
          </TouchableOpacity>
        ))}
      </View>
      <Button
        title="INBOX_CREATE_LABEL"
        size="sm"
        variant="outlined"
        isLoading={isLoading}
        onPress={() => void submit()}
      />
    </View>
  );
}
