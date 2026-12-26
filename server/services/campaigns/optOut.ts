import "server-only";
import { MarketingOptOutSource, Prisma, SenderType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { normalizePhone } from "@/lib/phone";
import {
  OPT_OUT_KEYWORDS,
  OPT_OUT_KEYWORDS_AFTER_CAMPAIGN,
  normalizeKeyword,
} from "@/lib/campaigns/shared";

/**
 * The opted-out list (docs/bulk-messages.md §6): contacts who asked for no more
 * campaign messages. Keyed by phone per clinic. Only campaigns read it.
 */

export async function addOptOut(args: {
  clinicId: string;
  phone: string;
  source: MarketingOptOutSource;
  campaignId?: string | null;
  createdById?: string | null;
}): Promise<boolean> {
  const phone = normalizePhone(args.phone);
  if (!phone) return false;
  try {
    await prisma.marketingOptOut.upsert({
      where: { clinicId_phone: { clinicId: args.clinicId, phone } },
      update: {},
      create: {
        clinicId: args.clinicId,
        phone,
        source: args.source,
        campaignId: args.campaignId ?? null,
        createdById: args.createdById ?? null,
      },
    });
    return true;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") return true;
    throw err;
  }
}

export async function removeOptOut(clinicId: string, phone: string): Promise<void> {
  const p = normalizePhone(phone);
  if (!p) return;
  await prisma.marketingOptOut.deleteMany({ where: { clinicId, phone: p } });
}

/** Of these phones, the ones on the clinic's opted-out list. */
export async function optedOutPhones(clinicId: string, phones: string[]): Promise<Set<string>> {
  if (phones.length === 0) return new Set();
  const rows = await prisma.marketingOptOut.findMany({
    where: { clinicId, phone: { in: phones } },
    select: { phone: true },
  });
  return new Set(rows.map((r) => r.phone));
}

/**
 * The campaign this contact is replying to: their most recent campaign
 * message, when it is also the last thing we sent in the conversation.
 */
async function answeringCampaign(
  clinicId: string,
  conversationId: string
): Promise<{ campaignId: string; recipientId: string } | null> {
  const lastOut = await prisma.message.findFirst({
    where: { conversationId, senderType: { in: [SenderType.ADMIN, SenderType.AGENT] } },
    orderBy: { createdAt: "desc" },
    select: { campaignRecipient: { select: { id: true, campaignId: true, clinicId: true } } },
  });
  const r = lastOut?.campaignRecipient;
  return r && r.clinicId === clinicId ? { campaignId: r.campaignId, recipientId: r.id } : null;
}

/**
 * Called for every inbound text from a contact. Returns true when it was an
 * opt-out request (it is then recorded, and the caller answers with a short
 * confirmation instead of the AI).
 */
export async function detectOptOutReply(args: {
  clinicId: string;
  conversationId: string;
  phone: string | null;
  text: string;
}): Promise<{ campaignId: string | null } | null> {
  if (!args.phone || args.text.length > 40) return null;
  const word = normalizeKeyword(args.text);
  if (!word) return null;
  const always = OPT_OUT_KEYWORDS.includes(word);
  const afterCampaign = OPT_OUT_KEYWORDS_AFTER_CAMPAIGN.includes(word);
  if (!always && !afterCampaign) return null;
  const answering = await answeringCampaign(args.clinicId, args.conversationId);
  if (!always && !answering) return null;
  await addOptOut({
    clinicId: args.clinicId,
    phone: args.phone,
    source: MarketingOptOutSource.KEYWORD,
    campaignId: answering?.campaignId ?? null,
  });
  return { campaignId: answering?.campaignId ?? null };
}

/** The confirmation sent back after an opt-out reply. */
export const OPT_OUT_CONFIRMATION =
  "تم إيقاف الرسائل الترويجية لهذا الرقم. يمكنك مراسلتنا في أي وقت، وسنرد عليك كالمعتاد.";

/** The opted-out page: newest first, searchable by phone. */
export async function listOptOuts(clinicId: string, query?: string) {
  const q = query?.replace(/\D/g, "");
  return prisma.marketingOptOut.findMany({
    where: { clinicId, ...(q ? { phone: { contains: q } } : {}) },
    orderBy: { createdAt: "desc" },
    take: 500,
    select: {
      id: true,
      phone: true,
      source: true,
      createdAt: true,
      campaign: { select: { id: true, name: true } },
      createdBy: { select: { fullName: true } },
    },
  });
}
