export interface ErrorStateProps {
  onRetry?: () => void;
  /** Translation key. Defaults to a generic "couldn't load" message. */
  title?: string;
  isCompact?: boolean;
}
