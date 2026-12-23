import { ReactNode } from 'react';

export interface InboxSheetProps {
  isVisible: boolean;
  onClose: () => void;
  /** Translation key (or plain text with `autoTranslateTitle={false}`). */
  title?: string;
  autoTranslateTitle?: boolean;
  children: ReactNode;
  /** Pinned under the scrollable content (submit buttons). */
  footer?: ReactNode;
  /** Let the content scroll (long lists). Defaults to true. */
  isScrollable?: boolean;
}
