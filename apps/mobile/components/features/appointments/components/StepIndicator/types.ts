export interface StepIndicatorProps {
  /** Translation keys, in order. */
  steps: readonly string[];
  /** Index of the current step. */
  current: number;
}
