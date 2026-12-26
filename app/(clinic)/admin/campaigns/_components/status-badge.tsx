import type { CampaignStatus } from "@prisma/client";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { CAMPAIGN_STATUS_LABEL } from "@/lib/campaigns/shared";

const VARIANT: Record<CampaignStatus, BadgeVariant> = {
  DRAFT: "muted",
  SCHEDULED: "info",
  RUNNING: "success",
  PAUSED: "warning",
  FINISHED: "neutral",
  CANCELLED: "danger",
};

export function CampaignStatusBadge({ status }: { status: CampaignStatus }) {
  return <Badge variant={VARIANT[status]}>{CAMPAIGN_STATUS_LABEL[status]}</Badge>;
}
