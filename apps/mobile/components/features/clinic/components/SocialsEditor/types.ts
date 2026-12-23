import { ClinicSocial } from '@/apis/@types/clinic';

export interface SocialsEditorProps {
  value: ClinicSocial[];
  onChange: (socials: ClinicSocial[]) => void;
  error?: string;
}
