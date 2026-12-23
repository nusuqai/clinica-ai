import { ID } from '@/apis/@types/common';

/** A medical specialty doctors are grouped by (clinic-scoped). */
export interface Specialty {
  id: ID;
  name: string;
  /** Doctors currently linked to this specialty. */
  doctorsCount: number;
}

export interface SpecialtyBody {
  name: string;
}
