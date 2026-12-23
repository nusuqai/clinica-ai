export interface SearchBarProps {
  /** Called with the debounced text (300ms). */
  onSearch: (text: string) => void;
  /** Translation key. */
  placeholder?: string;
  defaultValue?: string;
}
