export type DateFieldMode = 'date' | 'time';

export interface DateFieldProps {
  /** "YYYY-MM-DD" for dates, "HH:mm" for times, or null when empty. */
  value: string | null | undefined;
  onChange: (value: string | null) => void;
  mode?: DateFieldMode;
  /** Translation key. */
  label?: string;
  /** Translation key. */
  placeholder?: string;
  error?: string;
  isOptional?: boolean;
  /** Shows a clear button when a value is set. */
  isClearable?: boolean;
  minimumDate?: Date;
  maximumDate?: Date;
  disabled?: boolean;
}
