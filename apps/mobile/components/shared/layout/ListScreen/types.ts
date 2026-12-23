import { ReactNode } from 'react';

export interface ListScreenProps {
  /** Fixed content above the list: TabScreenHeader, search, filters. */
  header?: ReactNode;
  /** The list (FlashList wrapper) or a QueryState around it. */
  children: ReactNode;
  /** Floating action (FAB). */
  floating?: ReactNode;
}
