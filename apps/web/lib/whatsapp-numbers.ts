import "server-only";
import { api, route, type ApiResult } from "@/lib/api";
import type { NumberRemovalImpact } from "@clinica/core/lib/meta/whatsapp-config";
import type {
  DeleteNumberResult,
  EvolutionDisconnectResult,
  EvolutionStartResult,
  EvolutionStatusResult,
  EvolutionSyncResult,
  RemovalImpactResult,
  SetBranchResult,
  SetPrimaryResult,
} from "@clinica/core/server/services/evolutionConnection";

type Answer<R> = Omit<Extract<R, { ok: true }>, "ok">;

/** `not_configured`: the number is gone, or the clinic has no such account. */
export function whatsappFailure(res: Extract<ApiResult, { ok: false }>) {
  const reason = res.status === 404 ? ("not_configured" as const) : ("error" as const);
  return { ok: false as const, reason, message: res.error };
}

/**
 * Managing WhatsApp numbers through the API (apps/api/src/modules/whatsapp/number-routes.ts):
 * the clinic's own at `whatsapp/numbers`, any clinic's under `platform/clinics/<id>/numbers`.
 * The answers keep the shapes the number cards take. `changed` refreshes the pages that
 * show the numbers.
 */
export function whatsappNumbers(base: string, changed: () => void) {
  const number = (id: string) => base + route`/${id}`;
  const after = <T>(res: ApiResult<T>) => {
    if (res.ok) changed();
    return res;
  };
  return {
    /** `configId` null links a new number, of `branchId` or (null) the whole clinic. */
    async start(
      configId: string | null,
      phone?: string,
      branchId?: string | null
    ): Promise<EvolutionStartResult> {
      const res = after(
        configId
          ? await api.post<Answer<EvolutionStartResult>>(`${number(configId)}/link`, { phone })
          : await api.post<Answer<EvolutionStartResult>>(base, { phone, branchId })
      );
      return res.ok ? { ok: true, ...res.data } : whatsappFailure(res);
    },
    async status(id: string): Promise<EvolutionStatusResult> {
      const res = await api.get<Answer<EvolutionStatusResult>>(`${number(id)}/status`);
      return res.ok ? { ok: true, ...res.data } : whatsappFailure(res);
    },
    async sync(id: string, mode: "fresh" | "resume"): Promise<EvolutionSyncResult> {
      const path = `${number(id)}/history-sync`;
      const res = await api.post<Answer<EvolutionSyncResult>>(path, { mode });
      return res.ok ? { ok: true, ...res.data } : whatsappFailure(res);
    },
    async stopSync(id: string): Promise<EvolutionSyncResult> {
      const res = await api.delete<Answer<EvolutionSyncResult>>(`${number(id)}/history-sync`);
      return res.ok ? { ok: true, ...res.data } : whatsappFailure(res);
    },
    async disconnect(id: string): Promise<EvolutionDisconnectResult> {
      const path = `${number(id)}/disconnect`;
      const res = after(await api.post<Answer<EvolutionDisconnectResult>>(path));
      return res.ok ? { ok: true, ...res.data } : { ok: false, error: res.error };
    },
    async remove(id: string): Promise<DeleteNumberResult> {
      const res = after(await api.delete(number(id)));
      return res.ok ? { ok: true } : { ok: false, error: res.error };
    },
    async setPrimary(id: string): Promise<SetPrimaryResult> {
      const res = after(await api.put(`${number(id)}/primary`));
      return res.ok ? { ok: true } : { ok: false, error: res.error };
    },
    async impact(id: string): Promise<RemovalImpactResult> {
      const res = await api.get<NumberRemovalImpact>(`${number(id)}/removal-impact`);
      return res.ok ? { ok: true, impact: res.data } : { ok: false, error: res.error };
    },
    async setBranch(id: string, branchId: string | null): Promise<SetBranchResult> {
      const res = after(await api.put(`${number(id)}/branch`, { branchId }));
      return res.ok ? { ok: true } : { ok: false, error: res.error };
    },
  };
}
