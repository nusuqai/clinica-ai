import { Channel, DateString } from '@/apis/@types/common';

/** AI assistant settings of the clinic (ClinicAiCredit + Clinic.debounceSeconds). */
export interface AiSettings {
  aiEnabled: boolean;
  voiceReplyEnabled: boolean;
  imageAnalysisEnabled: boolean;
  imageAutoReplyEnabled: boolean;
  /** Seconds the assistant waits for more messages before replying (5–120). */
  debounceSeconds: number;
  unitBalance: number;
  lowUnitsThreshold: number;
}

export type UpdateAiSettingsBody = Partial<
  Pick<
    AiSettings,
    | 'aiEnabled'
    | 'voiceReplyEnabled'
    | 'imageAnalysisEnabled'
    | 'imageAutoReplyEnabled'
    | 'debounceSeconds'
  >
>;

export const DEBOUNCE_SECONDS_MIN = 5;
export const DEBOUNCE_SECONDS_MAX = 120;

/** AiUsageLog.kind */
export type AiUsageKind =
  'REPLY' | 'TRANSCRIPTION' | 'TTS' | 'EXTRACTION' | 'STAFF_REPLY' | 'MEMORY';

export const AI_USAGE_KINDS: AiUsageKind[] = [
  'REPLY',
  'TRANSCRIPTION',
  'TTS',
  'EXTRACTION',
  'STAFF_REPLY',
  'MEMORY',
];

/** Unit balance and consumption for a period (reports + usage screen). */
export interface AiUnitsStats {
  remaining: number;
  consumed: number;
  dailyAverage: number;
  perConversation: number;
  /** Null when there is no consumption to project from. */
  projectedDaysLeft: number | null;
  lowUnitsThreshold: number;
}

export interface AiDailyUsage {
  date: DateString;
  units: number;
}

export interface AiChannelUsage {
  channel: Channel;
  units: number;
}

export interface AiKindUsage {
  kind: AiUsageKind;
  units: number;
  /** Number of logged calls. */
  count: number;
}

export interface AiUsageParams {
  /** Period length in days. Defaults to 30 on the backend. */
  days?: number;
}

export interface AiUsageReport {
  summary: AiUnitsStats;
  /** One entry per day of the period, oldest first. */
  daily: AiDailyUsage[];
  byChannel: AiChannelUsage[];
  byKind: AiKindUsage[];
}
