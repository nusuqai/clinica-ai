import { ReactNode } from 'react';

export interface RepeatRowProps {
  /** Plain text, e.g. "Procedure 2". */
  title: string;
  onRemove: () => void;
  children: ReactNode;
}
