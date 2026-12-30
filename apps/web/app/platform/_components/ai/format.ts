// Number formatting for the platform's AI analytics. Western digits and LTR
// throughout: these are ledger figures, read and compared column by column.

const en = (n: number, opts?: Intl.NumberFormatOptions) => n.toLocaleString("en-US", opts);

export const count = (n: number) => en(Math.round(n));

/** Units can be fractional (a price of 0.5): 1,284 · 12.5 · 0.25 */
export const units = (n: number) => en(n, { maximumFractionDigits: 2 });

/** 1,284 · 12.9K · 4.2M */
export const compact = (n: number) =>
  Math.abs(n) < 10_000 ? count(n) : en(n, { notation: "compact", maximumFractionDigits: 1 });

/** Whole-dollar-ish totals: $1,284.50 */
export const usd = (n: number) =>
  `$${en(n, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * Per-unit and per-chat costs are fractions of a cent, so they keep enough
 * significant digits to compare: $0.0042, $0.00031.
 */
export const usdFine = (n: number) =>
  n === 0 ? "$0" : n >= 1 ? usd(n) : `$${en(n, { maximumSignificantDigits: 2 })}`;

export const pct = (share: number) =>
  `${en(share * 100, { maximumFractionDigits: share < 0.1 ? 1 : 0 })}%`;

export const decimal = (n: number) => en(n, { maximumFractionDigits: 1 });

/** Audio seconds → "3h 12m" / "4m 10s". */
export const duration = (seconds: number) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.round(seconds % 60);
  return h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m ${s}s` : `${s}s`;
};
