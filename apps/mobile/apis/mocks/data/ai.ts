/** Dummy AI settings and unit usage, shared by the ai and reports handlers. TEMPORARY — see apis/mocks/router.ts. */
import dayjs from 'dayjs';
import {
  AI_USAGE_KINDS,
  AiChannelUsage,
  AiDailyUsage,
  AiKindUsage,
  AiSettings,
  AiUnitsStats,
  AiUsageKind,
} from '@/apis/services/ai/types';
import { day } from '../utils';

/** Matches the home dashboard card (unitBalance 1840, threshold 500). */
export const aiSettings: AiSettings = {
  aiEnabled: true,
  voiceReplyEnabled: true,
  imageAnalysisEnabled: true,
  imageAutoReplyEnabled: false,
  debounceSeconds: 20,
  unitBalance: 1840,
  lowUnitsThreshold: 500,
};

/** Deterministic 0..1 noise so the chart keeps its shape between refetches. */
const noise = (n: number) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** One entry per day, oldest first; Fridays and Saturdays are quieter. */
export const aiDailyUsage = (days: number): AiDailyUsage[] =>
  Array.from({ length: days }, (_, index) => {
    const offset = index - (days - 1);
    const date = dayjs().add(offset, 'day');
    const weekday = date.day();
    const isWeekend = weekday === 5 || weekday === 6;
    const base = isWeekend ? 28 : 64;
    const units = Math.round(base + noise(date.date() + date.month() * 31) * (isWeekend ? 18 : 40));
    return { date: day(offset), units };
  });

const sum = (items: { units: number }[]) => items.reduce((total, item) => total + item.units, 0);

const KIND_SHARE: Record<AiUsageKind, { share: number; unitsPerCall: number }> = {
  REPLY: { share: 0.58, unitsPerCall: 2 },
  TRANSCRIPTION: { share: 0.12, unitsPerCall: 1 },
  TTS: { share: 0.07, unitsPerCall: 1 },
  EXTRACTION: { share: 0.1, unitsPerCall: 1 },
  STAFF_REPLY: { share: 0.09, unitsPerCall: 2 },
  MEMORY: { share: 0.04, unitsPerCall: 1 },
};

export const aiUsageByChannel = (consumed: number): AiChannelUsage[] => {
  const whatsapp = Math.round(consumed * 0.83);
  return [
    { channel: 'WHATSAPP', units: whatsapp },
    { channel: 'WEB', units: consumed - whatsapp },
  ];
};

export const aiUsageByKind = (consumed: number): AiKindUsage[] =>
  AI_USAGE_KINDS.map((kind) => {
    const units = Math.round(consumed * KIND_SHARE[kind].share);
    return { kind, units, count: Math.max(1, Math.round(units / KIND_SHARE[kind].unitsPerCall)) };
  }).sort((a, b) => b.units - a.units);

/** Unit balance and consumption over the last `days` days. */
export const aiUnitsStats = (days: number): AiUnitsStats => {
  const consumed = sum(aiDailyUsage(days));
  const dailyAverage = Math.round((consumed / days) * 10) / 10;
  const conversations = Math.max(1, Math.round(days * 9.5));
  return {
    remaining: aiSettings.unitBalance,
    consumed,
    dailyAverage,
    perConversation: Math.round((consumed / conversations) * 10) / 10,
    projectedDaysLeft: dailyAverage > 0 ? Math.round(aiSettings.unitBalance / dailyAverage) : null,
    lowUnitsThreshold: aiSettings.lowUnitsThreshold,
  };
};
