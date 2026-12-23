export interface ChipOption<T extends string = string> {
  value: T;
  /** Translation key, or plain text when `autoTranslate` is false on the option. */
  label: string;
  autoTranslate?: boolean;
  /** Optional count shown after the label. */
  count?: number;
}

export interface ChipGroupProps<T extends string = string> {
  options: ChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Horizontal scroll (filters bar) instead of wrapping rows. Defaults to true. */
  isScrollable?: boolean;
}
