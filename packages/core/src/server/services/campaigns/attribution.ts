import "#server-only";
import { CampaignRecipientStatus as RS } from "@prisma/client";
import { prisma } from "../../../lib/prisma";

/**
 * The campaign message a new booking is credited to (docs/bulk-messages.md
 * §9): the newest campaign message delivered to THIS patient (their profile or
 * their phone) within that campaign's attribution window. Only people we
 * messaged count — not every booking made while a campaign ran. Shown as the
 * appointment's campaign label.
 */
export async function campaignRecipientForBooking(
  clinicId: string,
  patientId: string
): Promise<string | null> {
  const profile = await prisma.profile.findUnique({
    where: { id: patientId },
    select: { phone: true },
  });
  const phone = profile?.phone?.replace(/\D/g, "") || null;
  const r = await prisma.campaignRecipient.findFirst({
    where: {
      clinicId,
      status: { in: [RS.SENT, RS.DELIVERED, RS.READ] },
      sentAt: { not: null },
      // Their profile, their phone, or a chat of theirs (covers hidden-number
      // chats, where the address is the chat id and not the phone).
      OR: [
        { profileId: patientId },
        { conversation: { userId: patientId } },
        ...(phone ? [{ address: phone }] : []),
      ],
    },
    orderBy: { sentAt: "desc" },
    select: { id: true, sentAt: true, campaign: { select: { attributionDays: true } } },
  });
  if (!r?.sentAt) return null;
  return Date.now() - r.sentAt.getTime() <= r.campaign.attributionDays * 86400_000 ? r.id : null;
}
