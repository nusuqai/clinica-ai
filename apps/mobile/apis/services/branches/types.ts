import { DayOfWeek, ID, PhoneEntry, TimeString } from '@/apis/@types/common';

/** Opening hours of one weekday. A day with no row is "not set". */
export interface BranchHour {
  dayOfWeek: DayOfWeek;
  isClosed: boolean;
  openTime: TimeString | null;
  closeTime: TimeString | null;
}

export interface Branch {
  id: ID;
  name: string;
  isMain: boolean;
  isActive: boolean;
  address: string | null;
  mapsUrl: string | null;
  nearestLandmark: string | null;
  directions: string | null;
  hasParking: boolean;
  parkingInfo: string | null;
  phones: PhoneEntry[];
  hours: BranchHour[];
  doctorCount: number;
}

/** Create / full update. Phones and hours replace the stored lists. */
export interface BranchBody {
  name: string;
  address?: string | null;
  mapsUrl?: string | null;
  nearestLandmark?: string | null;
  directions?: string | null;
  hasParking: boolean;
  parkingInfo?: string | null;
  phones: PhoneEntry[];
  hours: BranchHour[];
}
