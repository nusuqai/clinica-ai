import { AlertVariable } from '@/apis/@types/assistant';

export interface AlertVariablesFieldProps {
  value: AlertVariable[];
  onChange: (value: AlertVariable[]) => void;
}
