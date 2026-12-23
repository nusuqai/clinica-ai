import { Control, FieldValues, Path } from 'react-hook-form';
import { DropDownProps } from '@/components/shared/ui/DropDown/types';

export type FormDropDownProps<T extends FieldValues> = Omit<
  DropDownProps,
  'onChange' | 'inputValue' | 'error'
> & {
  control: Control<T>;
  name: Path<T>;
  /** Translation key shown when the field is empty on submit. */
  requiredMessage?: string;
};
