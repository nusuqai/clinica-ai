"use client";

import {
  BarChart3,
  Bot,
  BookOpen,
  Coins,
  HeartPulse,
  Info,
  MessageCircle,
  ScrollText,
} from "lucide-react";
import UrlTabs from "@/components/general/url-tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { AiAnalyticsSkeleton } from "@/app/platform/_components/ai/skeleton";
import { CLINIC_TABS } from "../tabs";

const ICONS = {
  info: <Info />,
  knowledge: <BookOpen />,
  health: <HeartPulse />,
  whatsapp: <MessageCircle />,
  agents: <Bot />,
  instructions: <ScrollText />,
  ai: <BarChart3 />,
  units: <Coins />,
} as const;

export function TabSkeleton() {
  return <Skeleton className="h-96 rounded-2xl" />;
}

const SKELETONS = Object.fromEntries(
  CLINIC_TABS.map((t) => [
    t.value,
    t.value === "ai" ? <AiAnalyticsSkeleton key="s" /> : <TabSkeleton key="s" />,
  ])
);

/** The clinic's tab bar, rendered by the [id] layout. */
export default function ClinicTabs({
  clinicId,
  children,
}: {
  clinicId: string;
  children: React.ReactNode;
}) {
  return (
    <UrlTabs
      basePath={`/platform/clinics/${clinicId}`}
      tabs={CLINIC_TABS.map((t) => ({ ...t, icon: ICONS[t.value] }))}
      defaultValue="info"
      skeletons={SKELETONS}
    >
      {children}
    </UrlTabs>
  );
}
