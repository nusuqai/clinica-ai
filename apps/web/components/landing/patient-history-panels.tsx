"use client";

import { CalendarCheck, FileText } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// "Past visits" / "treatment record" on the clinic home page, as two tabs over
// one card. The panel bodies are rendered on the server and handed in as nodes;
// the inactive tab isn't mounted, so its list loads only when opened.

interface PatientHistoryPanelsProps {
  completedCount: number;
  recordCount: number;
  pastVisits: React.ReactNode;
  records: React.ReactNode;
}

const TRIGGER =
  "group flex-1 gap-2.5 rounded-xl px-4 py-2.5 text-[13px] text-text/60 hover:bg-background hover:text-text data-[state=active]:bg-primary data-[state=active]:font-semibold data-[state=active]:text-white data-[state=active]:shadow-[0_10px_22px_-12px_rgb(var(--brand-primary)/0.6)] sm:flex-none";
const COUNT =
  "rounded-full bg-background px-2 py-0.5 font-heading text-[11px] font-bold tabular-nums text-text/60 group-data-[state=active]:bg-white/15 group-data-[state=active]:text-accent";

export function PatientHistoryPanels({
  completedCount,
  recordCount,
  pastVisits,
  records,
}: PatientHistoryPanelsProps) {
  return (
    <Tabs defaultValue="visits" dir="rtl">
      <TabsList className="mb-5 flex w-full gap-1.5 rounded-2xl border-border bg-surface p-1.5 shadow-[0_8px_24px_-18px_rgb(var(--brand-primary)/0.18)] sm:w-fit">
        <TabsTrigger value="visits" className={TRIGGER}>
          <CalendarCheck />
          زياراتي السابقة
          <span className={COUNT}>{completedCount}</span>
        </TabsTrigger>
        <TabsTrigger value="records" className={TRIGGER}>
          <FileText />
          سجلي العلاجي
          <span className={COUNT}>{recordCount}</span>
        </TabsTrigger>
      </TabsList>

      <div>
        <TabsContent value="visits">{pastVisits}</TabsContent>
        <TabsContent value="records">{records}</TabsContent>
      </div>
    </Tabs>
  );
}
