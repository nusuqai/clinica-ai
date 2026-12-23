export interface ValidityDaysFieldProps {
  /** Typed number of days. */
  value: string;
  onChange: (value: string) => void;
  error?: string;
}
