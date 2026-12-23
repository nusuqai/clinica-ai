import { ReactNode } from 'react';

export interface FormSectionProps {
  /** Translation key. */
  title: string;
  /** Translation key: one short line under the title. */
  hint?: string;
  children: ReactNode;
}
