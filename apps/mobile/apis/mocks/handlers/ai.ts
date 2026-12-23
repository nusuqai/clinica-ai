/** Dummy-data routes for the ai feature. TEMPORARY — see apis/mocks/router.ts. */
import {
  AiSettings,
  AiUsageReport,
  DEBOUNCE_SECONDS_MAX,
  DEBOUNCE_SECONDS_MIN,
  UpdateAiSettingsBody,
} from '@/apis/services/ai/types';
import {
  aiDailyUsage,
  aiSettings,
  aiUnitsStats,
  aiUsageByChannel,
  aiUsageByKind,
} from '../data/ai';
import { MockRoute } from '../router';
import { readBody } from '../utils';

const routes: MockRoute[] = [
  {
    method: 'GET',
    path: '/ai/settings',
    handler: (): AiSettings => ({ ...aiSettings }),
  },
  {
    method: 'PATCH',
    path: '/ai/settings',
    handler: ({ body }): AiSettings => {
      const patch = readBody<UpdateAiSettingsBody>(body);
      (Object.keys(patch) as (keyof UpdateAiSettingsBody)[]).forEach((key) => {
        const value = patch[key];
        if (value === undefined) return;
        if (key === 'debounceSeconds') {
          aiSettings.debounceSeconds = Math.min(
            DEBOUNCE_SECONDS_MAX,
            Math.max(DEBOUNCE_SECONDS_MIN, Number(value))
          );
        } else {
          aiSettings[key] = Boolean(value);
        }
      });
      return { ...aiSettings };
    },
  },
  {
    method: 'GET',
    path: '/ai/usage',
    handler: ({ query }): AiUsageReport => {
      const days = Math.min(365, Math.max(1, Number(query.days) || 30));
      const summary = aiUnitsStats(days);
      return {
        summary,
        daily: aiDailyUsage(days),
        byChannel: aiUsageByChannel(summary.consumed),
        byKind: aiUsageByKind(summary.consumed),
      };
    },
  },
];

export default routes;
