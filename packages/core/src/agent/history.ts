/**
 * Compacting old tool results before they're replayed to the model (#29).
 *
 * Every earlier tool call is replayed on every LLM call of every later turn, so
 * a 2–20 KB `search_services` / `list_branches` result from five turns ago is
 * paid for again and again. The model only still needs what it may refer back
 * to — the IDs it must not invent and the few values it showed the patient
 * (names, dates, times, prices, statuses). Long free text (descriptions,
 * addresses, notes, instructions) and empty fields are dropped; read results go
 * stale anyway, and the agent re-calls a tool when it needs the full picture.
 *
 * Only OLDER turns are compacted — the most recent tool-calling turn is replayed
 * in full, because the patient's next message usually answers it ("the second
 * one", "10:30").
 */

/** Keys whose values are long prose the model never needs to re-read later. */
const DROP_KEYS = new Set([
  "description",
  "agentNotes",
  "prepInstructions",
  "preOpInstructions",
  "postOpInstructions",
  "address",
  "branchAddress",
  "nearestLandmark",
  "hasParking",
  "primaryPhone",
  "sex",
  "note",
  "nextStep",
  "recentUse",
  "hasMore",
  "page",
  // Catalog decoration: re-fetched with the tool when it matters again.
  "kind",
  "unit",
  "category",
  "categoryId",
  "savingsAvailable",
  "title",
  "isMain",
]);

/** Per-key reducers for the heavy list shapes. */
const REDUCE: Record<string, (v: unknown) => unknown> = {
  // A provider COUNT on catalog rows — but list_service_providers' own list
  // lives under the same key, so only the number is dropped.
  providers: (v) => (typeof v === "number" ? undefined : v),
  // search_services lists every branch NAME per service — 6× per row.
  branches: (v) => (Array.isArray(v) && v.every((x) => typeof x === "string") ? undefined : v),
  // { label, endsOn, priceAfterOffer } → just the price the patient saw.
  offer: (v) =>
    v && typeof v === "object" && "priceAfterOffer" in v ? (v as { priceAfterOffer: unknown }).priceAfterOffer : v,
  requiresPreCheck: (v) =>
    v && typeof v === "object" && "preCheckService" in v ? (v as { preCheckService: unknown }).preCheckService : v,
};

/** Free text kept, but trimmed. IDs are never trimmed (uuids are 36 chars). */
const MAX_STRING = 80;
/** Long lists keep their head — enough to resolve "the third one". */
const MAX_ARRAY = 25;

function isEmpty(v: unknown): boolean {
  if (v === null || v === undefined || v === "") return true;
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === "object") return Object.keys(v as object).length === 0;
  return false;
}

function compactValue(v: unknown, depth: number): unknown {
  if (typeof v === "string") return v.length > MAX_STRING ? v.slice(0, MAX_STRING) + "…" : v;
  if (Array.isArray(v)) {
    const items = v.slice(0, MAX_ARRAY).map((x) => compactValue(x, depth + 1)).filter((x) => !isEmpty(x));
    if (v.length > MAX_ARRAY) items.push(`…(+${v.length - MAX_ARRAY})`);
    return items;
  }
  if (v && typeof v === "object") {
    // Deeply nested structures are rare in our tools; past this depth a short
    // marker is cheaper than walking on.
    if (depth > 5) return "…";
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      if (DROP_KEYS.has(k)) continue;
      const c = compactValue(REDUCE[k] ? REDUCE[k](val) : val, depth + 1);
      // `false` is kept: "available: false" / "bookable: false" carry meaning.
      if (!isEmpty(c)) out[k] = c;
    }
    return out;
  }
  return v;
}

/**
 * The compact replay form of one tool result, as the string a ToolMessage
 * carries. Errors are kept verbatim (short, and the model must know it failed).
 */
export function compactToolResult(result: unknown): string {
  if (typeof result === "string") {
    return result.length > 400 ? result.slice(0, 400) + "…" : result;
  }
  if (result && typeof result === "object" && "error" in result) {
    return JSON.stringify(result);
  }
  return JSON.stringify(compactValue(result, 0) ?? null);
}
