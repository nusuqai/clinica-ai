import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { requirePermission } from "@/lib/auth";
import type { aiSettingsPage } from "@clinica/core/server/screens/admin";
import { load } from "@/lib/api";
import PageHeader from "@/components/admin/page-header";
import AiSettingsForm from "@/components/admin/ai/ai-settings-form";
import { Button } from "@/components/ui/button";

export default async function AiSettingsPage() {
  await requirePermission("agent");
  const settings = await load<typeof aiSettingsPage>("ai-settings");

  return (
    <div>
      <PageHeader
        title="المساعد الذكي"
        subtitle="تحكّم في الرد الآلي على العملاء وتابع رصيد الوحدات"
        action={
          <Button
            asChild
            variant="outline"
            className="h-auto gap-2 rounded-xl bg-transparent px-3 py-2 text-sm font-normal hover:bg-muted"
          >
            <Link href={`/admin/ai/usage`}>
              <BarChart3 className="h-4 w-4" />
              تقرير الاستهلاك
            </Link>
          </Button>
        }
      />
      <div className="max-w-xl">
        <AiSettingsForm
          initialEnabled={settings.aiEnabled}
          initialVoiceReplyEnabled={settings.voiceReplyEnabled}
          initialImageAnalysisEnabled={settings.imageAnalysisEnabled}
          initialImageAutoReplyEnabled={settings.imageAutoReplyEnabled}
          initialDebounceSeconds={settings.debounceSeconds}
          unitBalance={settings.unitBalance}
          lowUnits={settings.lowUnits}
          sufficient={settings.sufficient}
        />
      </div>
    </div>
  );
}
