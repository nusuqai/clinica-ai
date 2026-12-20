/** Where text sits on its line. "start" is the right in Arabic, the left in English. */
export type Align = "start" | "center" | "end";

export const ALIGN_OPTIONS: { value: Align; label: string }[] = [
  { value: "start", label: "بداية السطر" },
  { value: "center", label: "منتصف السطر" },
  { value: "end", label: "نهاية السطر" },
];

export const ALIGN_TEXT: Record<Align, string> = {
  start: "",
  center: "text-center",
  end: "text-end",
};
/** For things stacked in a column. */
export const ALIGN_COLUMN: Record<Align, string> = {
  start: "items-start",
  center: "items-center text-center",
  end: "items-end text-end",
};
/** For things side by side, like buttons. */
export const ALIGN_ROW: Record<Align, string> = {
  start: "",
  center: "justify-center",
  end: "justify-end",
};
