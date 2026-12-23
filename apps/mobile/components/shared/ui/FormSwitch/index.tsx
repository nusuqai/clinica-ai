import { Controller, FieldValues } from 'react-hook-form';
import SwitchRow from './SwitchRow';
import { FormSwitchProps } from './types';

export { SwitchRow };

/** `SwitchRow` bound to a react-hook-form field. */
export default function FormSwitch<T extends FieldValues>({
  control,
  name,
  ...rowProps
}: FormSwitchProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange } }) => (
        <SwitchRow {...rowProps} value={!!value} onValueChange={onChange} />
      )}
    />
  );
}
