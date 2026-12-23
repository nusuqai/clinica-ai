import { ClinicSocial } from '@/apis/services/clinic/types';

export interface SocialsEditorProps {
  value: ClinicSocial[];
  onChange: (socials: ClinicSocial[]) => void;
  error?: string;
}
