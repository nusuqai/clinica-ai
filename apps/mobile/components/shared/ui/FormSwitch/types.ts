import { Control, FieldValues, Path } from 'react-hook-form';

export interface SwitchRowProps {
  /** Translation key. */
  label: string;
  /** Translation key. */
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}

export type FormSwitchProps<T extends FieldValues> = Omit<
  SwitchRowProps,
  'value' | 'onValueChange'
> & {
  control: Control<T>;
  name: Path<T>;
};
