import { redirect } from "next/navigation";

// Old address (still linked from low-units alert emails already sent).
export default function Page() {
  redirect("/platform/ai?tab=clinics");
}
