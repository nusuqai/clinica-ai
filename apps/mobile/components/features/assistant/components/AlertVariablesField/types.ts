import { AlertVariable } from '@/apis/services/assistant/types';

export interface AlertVariablesFieldProps {
  value: AlertVariable[];
  onChange: (value: AlertVariable[]) => void;
}
