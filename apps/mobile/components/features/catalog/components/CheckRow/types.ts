export interface CheckRowProps {
  /** Plain text (API data). */
  label: string;
  /** Plain text under the label. */
  description?: string;
  checked: boolean;
  onPress: () => void;
  disabled?: boolean;
}
