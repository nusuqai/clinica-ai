import { Controller, FieldValues } from 'react-hook-form';
import DropDown from '@/components/shared/ui/DropDown';
import { FormDropDownProps } from './types';

/** `DropDown` bound to a react-hook-form field. */
export default function FormDropDown<T extends FieldValues>({
  control,
  name,
  requiredMessage,
  isMulti,
  ...dropDownProps
}: FormDropDownProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      rules={
        requiredMessage
          ? {
              validate: (value) =>
                (Array.isArray(value)
                  ? value.length > 0
                  : value !== undefined && value !== null && value !== '') || requiredMessage,
            }
          : undefined
      }
      render={({ field: { value, onChange }, fieldState }) => (
        <DropDown
          {...dropDownProps}
          isMulti={isMulti}
          inputValue={value ?? (isMulti ? [] : '')}
          onChange={(next) => onChange(next ?? (isMulti ? [] : ''))}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}
