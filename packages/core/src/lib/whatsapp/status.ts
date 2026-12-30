/**
 * Delivery status updates for messages WE sent, from either provider, in one
 * shape (docs/bulk-messages.md §10). Applied by server/services/messageStatus.ts.
 *
 *   Meta:      webhook `statuses[]` (sent / delivered / read / failed + errors[])
 *   Evolution: `messages.update` events (SERVER_ACK / DELIVERY_ACK / READ / PLAYED / ERROR)
 */

export type DeliveryState = "SENT" | "DELIVERED" | "READ" | "FAILED";

export interface DeliveryUpdate {
  /** The provider's message id: Meta wamid / Evolution key.id. */
  providerMessageId: string;
  state: DeliveryState;
  /** Meta error code on FAILED (e.g. "131049"). */
  errorCode?: string;
  errorMessage?: string;
  at: Date;
  /** Evolution: the contact's hidden-number id (`…@lid`) when the receipt came
   *  back keyed by it. A message sent to a phone gets its receipt keyed by the
   *  contact's LID: the one place that links the two before they reply. */
  contactLid?: string;
}

/** Higher = further along. A late "delivered" never undoes a "read". */
export const DELIVERY_RANK: Record<DeliveryState, number> = {
  SENT: 1,
  DELIVERED: 2,
  READ: 3,
  FAILED: 0,
};

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj | undefined =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : undefined;
const str = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);

/** Meta webhook body → status updates (every entry / change). */
export function parseMetaStatuses(payload: Obj): DeliveryUpdate[] {
  const out: DeliveryUpdate[] = [];
  const entries = Array.isArray(payload.entry) ? payload.entry : [];
  for (const entry of entries) {
    const changes = obj(entry)?.changes;
    if (!Array.isArray(changes)) continue;
    for (const change of changes) {
      const statuses = obj(obj(change)?.value)?.statuses;
      if (!Array.isArray(statuses)) continue;
      for (const raw of statuses) {
        const s = obj(raw);
        const id = str(s?.id);
        const status = str(s?.status);
        if (!id || !status) continue;
        const state: DeliveryState | null =
          status === "sent"
            ? "SENT"
            : status === "delivered"
              ? "DELIVERED"
              : status === "read"
                ? "READ"
                : status === "failed"
                  ? "FAILED"
                  : null;
        if (!state) continue;
        const err = obj(Array.isArray(s?.errors) ? s.errors[0] : undefined);
        const ts = Number(str(s?.timestamp) ?? s?.timestamp);
        out.push({
          providerMessageId: id,
          state,
          errorCode: err?.code !== undefined ? String(err.code) : undefined,
          errorMessage: str(err?.title) ?? str(err?.message),
          at: Number.isFinite(ts) && ts > 0 ? new Date(ts * 1000) : new Date(),
        });
      }
    }
  }
  return out;
}

/** A contact's marketing preference from Meta's `user_preferences` webhook. */
export interface MarketingPreference {
  /** wa_id (digits). */
  phone: string;
  /** "stop" = no more marketing messages; "resume" = wants them again. */
  value: "stop" | "resume";
}

export function parseMetaUserPreferences(payload: Obj): MarketingPreference[] {
  const out: MarketingPreference[] = [];
  const entries = Array.isArray(payload.entry) ? payload.entry : [];
  for (const entry of entries) {
    const changes = obj(entry)?.changes;
    if (!Array.isArray(changes)) continue;
    for (const change of changes) {
      const prefs = obj(obj(change)?.value)?.user_preferences;
      if (!Array.isArray(prefs)) continue;
      for (const raw of prefs) {
        const p = obj(raw);
        const phone = str(p?.wa_id)?.replace(/\D/g, "");
        const value = str(p?.value);
        if (!phone || (value !== "stop" && value !== "resume")) continue;
        if (p?.category && p.category !== "marketing_messages") continue;
        out.push({ phone, value });
      }
    }
  }
  return out;
}

const EVOLUTION_STATES: Record<string, DeliveryState> = {
  SERVER_ACK: "SENT",
  DELIVERY_ACK: "DELIVERED",
  READ: "READ",
  PLAYED: "READ",
  ERROR: "FAILED",
  // Baileys' numeric WAMessageStatus.
  "0": "FAILED",
  "2": "SENT",
  "3": "DELIVERED",
  "4": "READ",
  "5": "READ",
};

/**
 * Evolution `messages.update` → status updates, for messages we sent (fromMe).
 * Evolution 2.x sends `data: { keyId, remoteJid, fromMe, status }`; older
 * builds `data: { key: { id, fromMe }, update: { status } }`. Both handled.
 */
export function parseEvolutionStatuses(payload: Obj): DeliveryUpdate[] {
  const event = (str(payload.event) ?? "").toLowerCase().replace(/\./g, "_");
  if (event !== "messages_update") return [];
  const items = Array.isArray(payload.data) ? payload.data : [payload.data];
  const out: DeliveryUpdate[] = [];
  for (const raw of items) {
    const d = obj(raw);
    if (!d) continue;
    const key = obj(d.key);
    const fromMe = d.fromMe ?? key?.fromMe;
    if (fromMe === false) continue;
    const id = str(d.keyId) ?? str(key?.id);
    const status = d.status ?? obj(d.update)?.status;
    const state = status === undefined ? undefined : EVOLUTION_STATES[String(status)];
    if (!id || !state) continue;
    const remoteJid = str(d.remoteJid) ?? str(key?.remoteJid);
    out.push({
      providerMessageId: id,
      state,
      at: new Date(),
      ...(remoteJid?.endsWith("@lid") ? { contactLid: remoteJid } : {}),
    });
  }
  return out;
}
