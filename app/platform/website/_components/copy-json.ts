import { toast } from "sonner";

export async function copyJson(value: unknown, done: string) {
  try {
    await navigator.clipboard.writeText(JSON.stringify(value, null, 2));
    toast.success(done);
  } catch {
    toast.error("تعذّر النسخ. اسمح للمتصفح بالوصول إلى الحافظة ثم أعد المحاولة.");
  }
}
