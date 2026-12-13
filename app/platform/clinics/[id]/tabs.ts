export const CLINIC_TABS = [
  { value: "info", label: "البيانات" },
  { value: "knowledge", label: "قاعدة المعرفة" },
  { value: "health", label: "ملف المريض" },
  { value: "whatsapp", label: "واتساب" },
  { value: "agents", label: "المساعد الذكي" },
  { value: "instructions", label: "تعليمات المساعد" },
  { value: "ai", label: "الاستهلاك" },
  { value: "units", label: "الوحدات" },
] as const;

export type ClinicTab = (typeof CLINIC_TABS)[number]["value"];

/** The ?tab= value if it names a tab, else the default "info". */
export function clinicTab(raw: string | null | undefined): ClinicTab {
  return CLINIC_TABS.some((t) => t.value === raw) ? (raw as ClinicTab) : "info";
}
