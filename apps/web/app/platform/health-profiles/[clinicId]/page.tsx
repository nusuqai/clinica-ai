import { redirect } from "next/navigation";

// Old address of a clinic's health-profile builder — now a tab of its page.
export default async function Page({ params }: { params: Promise<{ clinicId: string }> }) {
  const { clinicId } = await params;
  redirect(`/platform/clinics/${clinicId}?tab=health`);
}
