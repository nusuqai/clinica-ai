import { PhoneEntry, SocialPlatform } from '@/apis/@types/common';

export interface ClinicSocial {
  platform: SocialPlatform;
  url: string;
}

/** The clinic's public profile (name, contact, socials). */
export interface ClinicInfo {
  name: string;
  description: string | null;
  phones: PhoneEntry[];
  socials: ClinicSocial[];
}

export interface UpdateClinicInfoBody {
  name: string;
  description?: string | null;
  phones: PhoneEntry[];
  socials: ClinicSocial[];
}
