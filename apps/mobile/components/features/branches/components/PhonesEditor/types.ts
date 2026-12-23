import { PhoneEntry } from '@/apis/@types/common';

export interface PhonesEditorProps {
  value: PhoneEntry[];
  onChange: (phones: PhoneEntry[]) => void;
  /** Translation key shown under the rows (validation). */
  error?: string;
}
