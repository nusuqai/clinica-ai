import Link from "next/link";
import { Megaphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";

/**
 * Marks a booking that came from a WhatsApp campaign (docs/bulk-messages.md
 * §10). With `href`, the badge links to the campaign.
 */
export default function CampaignBadge({
  campaign,
  href,
  className,
}: {
  campaign: { id: string; name: string } | null;
  href?: string;
  className?: string;
}) {
  if (!campaign) return null;
  const body = (
    <>
      <Megaphone className="h-3 w-3 shrink-0" />
      <span className="truncate">حملة: {campaign.name}</span>
    </>
  );
  return href ? (
    <Badge asChild variant="violet" className={`max-w-full ${className ?? ""}`}>
      <Link href={href} onClick={(e) => e.stopPropagation()} title={campaign.name}>
        {body}
      </Link>
    </Badge>
  ) : (
    <Badge variant="violet" className={`max-w-full ${className ?? ""}`} title={campaign.name}>
      {body}
    </Badge>
  );
}
