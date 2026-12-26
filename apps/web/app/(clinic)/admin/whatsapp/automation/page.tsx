import { requirePermission } from "@/lib/auth";
import type { automationPage } from "@clinica/core/server/screens/admin";
import { load } from "@/lib/api";
import PageHeader from "@/components/admin/page-header";
import AppointmentAutomation from "@/components/admin/whatsapp/appointment-automation";

export default async function WhatsAppAutomationPage() {
  await requirePermission("whatsapp");
  const { provider } = await load<typeof automationPage>("whatsapp/automation");

  return (
    <div>
      <PageHeader title="التذكيرات والمتابعة والتقييم" />
      <AppointmentAutomation provider={provider} />
    </div>
  );
}
