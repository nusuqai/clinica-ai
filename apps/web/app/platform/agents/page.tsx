import { redirect } from "next/navigation";

// Old per-feature page: this now lives in each clinic's page, as a tab.
export default function Page() {
  redirect("/platform/clinics");
}
