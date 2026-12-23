import {
  Attachment,
  DateString,
  HealthAnswerSource,
  HealthQuestionAudience,
  HealthQuestionType,
  ID,
  Money,
  ProcedureKind,
} from '@/apis/@types/common';

/* ─── Treatment records ───────────────────────────────────────────────────── */

export interface TreatmentProcedure {
  id: ID;
  kind: ProcedureKind;
  name: string;
  note: string | null;
  cost: Money | null;
}

export interface Prescription {
  id: ID;
  drugName: string;
  dose: string | null;
  frequency: string | null;
  durationDays: number | null;
  instructions: string | null;
}

/** What happened clinically during a visit. */
export interface TreatmentRecord {
  id: ID;
  patientId: ID;
  doctorId: ID;
  doctorName: string;
  branchId: ID | null;
  appointmentId: ID | null;
  /** "YYYY-MM-DD". */
  visitDate: DateString;
  chiefComplaint: string | null;
  diagnosis: string | null;
  clinicalNotes: string | null;
  followUpDate: DateString | null;
  procedures: TreatmentProcedure[];
  prescriptions: Prescription[];
  attachments: Attachment[];
  /** Number of earlier versions kept in the record's history. */
  revisionsCount: number;
  createdAt: DateString;
}

/** A completed visit of the patient with no record yet (offered as "add record"). */
export interface VisitWithoutRecord {
  appointmentId: ID;
  date: DateString;
  doctorName: string;
}

export interface PatientTreatmentTimeline {
  records: TreatmentRecord[];
  visitsWithoutRecord: VisitWithoutRecord[];
}

export interface ProcedureBody {
  kind: ProcedureKind;
  name: string;
  cost?: number | null;
  note?: string | null;
}

export interface PrescriptionBody {
  drugName: string;
  dose?: string | null;
  frequency?: string | null;
  durationDays?: number | null;
  instructions?: string | null;
}

export interface TreatmentRecordBody {
  visitDate: string;
  followUpDate?: string | null;
  chiefComplaint?: string | null;
  diagnosis?: string | null;
  clinicalNotes?: string | null;
  procedures: ProcedureBody[];
  prescriptions: PrescriptionBody[];
}

export interface CreateTreatmentRecordBody extends TreatmentRecordBody {
  patientId: ID;
  /** Set when the record documents a visit. */
  appointmentId?: ID;
}

/* ─── Health profile ──────────────────────────────────────────────────────── */

export interface HealthQuestionOption {
  id: ID;
  label: string;
}

/** The patient's current answer to a question. */
export interface HealthAnswer {
  /** TEXT / NUMBER / BOOLEAN value; null for SELECT (see `optionId`). */
  value: string | number | boolean | null;
  optionId: ID | null;
  /** SELECT: the chosen option's label (snapshot). */
  optionLabel: string | null;
  source: HealthAnswerSource;
  updatedByName: string | null;
  updatedAt: DateString;
}

export interface HealthQuestion {
  id: ID;
  /** Follow-up questions point to a BOOLEAN parent. */
  parentId: ID | null;
  /** The parent answer that reveals this follow-up. */
  showWhen: boolean | null;
  label: string;
  helpText: string | null;
  type: HealthQuestionType;
  audience: HealthQuestionAudience;
  required: boolean;
  minValue: number | null;
  maxValue: number | null;
  unit: string | null;
  multiline: boolean;
  placeholder: string | null;
  options: HealthQuestionOption[];
  answer: HealthAnswer | null;
}

export interface HealthProfileSection {
  id: ID;
  title: string;
  description: string | null;
  questions: HealthQuestion[];
}

export interface PatientHealthProfile {
  patientId: ID;
  patientName: string;
  sections: HealthProfileSection[];
  /** Required visible questions with no answer. */
  requiredUnansweredCount: number;
  updatedAt: DateString | null;
}

export interface HealthAnswerBody {
  questionId: ID;
  /** TEXT / NUMBER / BOOLEAN; null clears the answer. */
  value?: string | number | boolean | null;
  /** SELECT; null clears the answer. */
  optionId?: ID | null;
}

export interface SaveHealthProfileBody {
  answers: HealthAnswerBody[];
}
