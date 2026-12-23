export interface SegmentOption<T extends string = string> {
  value: T;
  /** Translation key. */
  label: string;
}

export interface SegmentedControlProps<T extends string = string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
}
