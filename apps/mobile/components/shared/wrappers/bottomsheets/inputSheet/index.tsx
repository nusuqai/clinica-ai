import { useState } from 'react';
import { View } from 'react-native';
import { SheetManager, SheetProps } from 'react-native-actions-sheet';
import Button from '@/components/shared/ui/Button';
import Input from '@/components/shared/ui/Input';
import SheetWrapper from '../sheetWrapper';
import styles from './styles';

/** One text field in a sheet (notes, rename, amounts). Open it with `showInput()`. */
export default function InputSheet(props: SheetProps<'input-sheet'>) {
  const {
    title,
    label,
    placeholder = 'TYPE_HERE',
    initialValue = '',
    isMultiline,
    isRequired,
    keyboardType,
    confirmTitle = 'SAVE',
  } = props.payload ?? { title: '' };
  const [value, setValue] = useState(initialValue);
  const [hasError, setHasError] = useState(false);

  const submit = () => {
    if (isRequired && !value.trim()) {
      setHasError(true);
      return;
    }
    SheetManager.hide(props.sheetId, { payload: { value: value.trim() } });
  };

  return (
    <SheetWrapper sheetId={props.sheetId} title={title} showSeperateLine={false}>
      <View style={styles.body}>
        <Input
          label={label}
          placeholder={placeholder}
          value={value}
          autoFocus
          multiline={isMultiline}
          keyboardType={keyboardType}
          inputStyle={isMultiline ? styles.multiline : undefined}
          onChangeText={(text) => {
            setValue(text);
            if (hasError) setHasError(false);
          }}
          error={hasError ? 'FIELD_REQUIRED' : undefined}
        />
        <View style={styles.actions}>
          <Button title={confirmTitle} onPress={submit} isFullWidth />
          <Button
            title="CANCEL"
            variant="outlined"
            onPress={() => SheetManager.hide(props.sheetId, { payload: {} })}
            isFullWidth
          />
        </View>
      </View>
    </SheetWrapper>
  );
}
