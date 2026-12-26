/** Colours a personal inbox label can have; how each looks is the web app's
 *  (lib/inbox-labels). Saved on `inbox_labels.color`: only append, never rename. */
export const LABEL_COLOR_KEYS = [
  "gray",
  "red",
  "orange",
  "amber",
  "green",
  "teal",
  "blue",
  "violet",
  "pink",
  "yellow",
  "lime",
  "cyan",
  "indigo",
  "purple",
  "rose",
] as const;

export type LabelColor = (typeof LABEL_COLOR_KEYS)[number];
