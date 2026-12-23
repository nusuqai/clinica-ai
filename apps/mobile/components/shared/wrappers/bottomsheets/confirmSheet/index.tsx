import { useState } from 'react';
import { View } from 'react-native';
import { SheetManager, SheetProps } from 'react-native-actions-sheet';
import Text from '@/components/shared/ui/Text/Base';
import Button from '@/components/shared/ui/Button';
import Input from '@/components/shared/ui/Input';
import SheetWrapper from '../sheetWrapper';
import styles from './styles';

/** Confirmation with an optional reason field. Open it with `showConfirm()`. */
export default function ConfirmSheet(props: SheetProps<'confirm-sheet'>) {
  const {
    title,
    description,
    autoTranslate = true,
    confirmTitle,
    isDestructive,
    reason,
  } = props.payload ?? { title: '' };
  const [reasonText, setReasonText] = useState('');
  const [hasError, setHasError] = useState(false);

  const close = (confirmed: boolean) => {
    if (confirmed && reason?.isRequired && !reasonText.trim()) {
      setHasError(true);
      return;
    }
    SheetManager.hide(props.sheetId, {
      payload: { confirmed, reason: reasonText.trim() || undefined },
    });
  };

  return (
    <SheetWrapper sheetId={props.sheetId} title={title} showSeperateLine={false}>
      <View style={styles.body}>
        {!!description && (
          <Text variant="md" color="body" isCentered autoTranslate={autoTranslate}>
            {description}
          </Text>
        )}
        {!!reason && (
          <Input
            label={reason.label}
            placeholder={reason.placeholder ?? 'TYPE_HERE'}
            isOptional={!reason.isRequired}
            multiline
            inputStyle={styles.multiline}
            value={reasonText}
            onChangeText={(text) => {
              setReasonText(text);
              if (hasError) setHasError(false);
            }}
            error={hasError ? 'FIELD_REQUIRED' : undefined}
          />
        )}
        <View style={styles.actions}>
          <Button
            title={confirmTitle ?? 'CONFIRM'}
            variant={isDestructive ? 'destructive' : 'primary'}
            onPress={() => close(true)}
            isFullWidth
          />
          <Button title="CANCEL" variant="outlined" onPress={() => close(false)} isFullWidth />
        </View>
      </View>
    </SheetWrapper>
  );
}
