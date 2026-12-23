import { InboxLabel } from '@/apis/services/inbox/types';

export interface LabelFormProps {
  /** Called with the new label after it was created. */
  onCreated?: (label: InboxLabel) => void;
}
